import { collectionCodePrefix } from "@/lib/collections/collectionCode";
import {
  DESCRIPTION_PROPERTY,
  toDescriptionValues,
} from "@/lib/entities/descriptionProperty";
import {
  normalizeEntityCode,
  takenCodeError,
  validateEntityCode,
} from "@/lib/entities/entityCode";
import type {
  CreatableKind,
  EntityCreation,
  EntityCreationResult,
  TypedCreatableKind,
} from "@/lib/entities/newEntity";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { ProjectCreation } from "@/lib/projects/model";
import type { SpaceCreation } from "@/lib/spaces/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { parseEntityHref } from "@/lib/utils/entityHref";
import { cleanRichText } from "./cleanRichText";
import type { ExperimentDto, ProjectDto, SpaceDto } from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { toPermId } from "./entityRequests";
import { fetchEntityType, toTypeId } from "./fetchEntityType";
import {
  fetchHighestNumber,
  fetchNextNumberOfType,
  type CodeScope,
} from "./nextCode";
import { sendInventorySpace } from "./elnSettings";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";

/** So often a generated code can be taken before the user has to enter one. */
const MAX_ATTEMPTS = 10;

const CREATIONS: Record<
  CreatableKind | "SPACE",
  [method: string, type: string]
> = {
  SPACE: ["createSpaces", "space.create.SpaceCreation"],
  PROJECT: ["createProjects", "project.create.ProjectCreation"],
  COLLECTION: ["createExperiments", "experiment.create.ExperimentCreation"],
  OBJECT: ["createSamples", "sample.create.SampleCreation"],
};

async function sendCreation(
  session: OpenbisSession,
  kind: CreatableKind | "SPACE",
  code: string,
  fields: Record<string, unknown>,
): Promise<EntityCreationResult> {
  const [method, type] = CREATIONS[kind];
  const [{ permId }] = await callOpenbis<{ permId: OpenbisPermId }[]>(
    session,
    method,
    [[dto(type, { code, ...fields })]],
  );
  return { ok: true, permId, code };
}

const isTakenCode = (error: unknown) =>
  error instanceof OpenbisError &&
  /already exists/.test(error.message) &&
  error.category === "conflict";

/** The project of the place, its space, and the collection if it is one. */
interface Place {
  project: { permId: string; code: string };
  space: { permId: string; code: string };
  collectionId?: string;
}

const PROJECT_WITH_SPACE = dto("project.fetchoptions.ProjectFetchOptions", {
  space: dto("space.fetchoptions.SpaceFetchOptions"),
});

async function fetchPlace(
  session: OpenbisSession,
  kind: TypedCreatableKind,
  placeId: string,
): Promise<Place | null> {
  const place = parseEntityHref(placeId);
  const toPlace = (
    reader: DtoReader,
    project: ProjectDto,
    collectionId?: string,
  ): Place | null => {
    if (project.space === null) return null;
    const space: SpaceDto = reader.read(project.space);
    const idOf = (entity: ProjectDto | SpaceDto) => ({
      permId: reader.read(entity.permId).permId,
      code: entity.code,
    });
    return { project: idOf(project), space: idOf(space), collectionId };
  };

  if (place?.kind === "PROJECT") {
    const result = await callOpenbis<Record<string, ProjectDto>>(
      session,
      "getProjects",
      [[toPermId("PROJECT", place.id)], PROJECT_WITH_SPACE],
    );
    const [project] = Object.values(result);
    return project ? toPlace(createDtoReader(result), project) : null;
  }
  if (place?.kind === "COLLECTION" && kind === "OBJECT") {
    const result = await callOpenbis<Record<string, ExperimentDto>>(
      session,
      "getExperiments",
      [
        [toPermId("COLLECTION", place.id)],
        dto("experiment.fetchoptions.ExperimentFetchOptions", {
          project: PROJECT_WITH_SPACE,
        }),
      ],
    );
    const [collection] = Object.values(result);
    if (!collection || collection.project === null) return null;
    const reader = createDtoReader(result);
    return toPlace(reader, reader.read(collection.project), place.id);
  }
  return null;
}

/**
 * Calls `create` with the next code that is free. Someone else can take it at
 * the same moment, and an entity in the trash still has its code.
 */
async function withGeneratedCode(
  session: OpenbisSession,
  scope: CodeScope,
  type: { code: string; prefix: string },
  create: (code: string) => Promise<EntityCreationResult>,
): Promise<EntityCreationResult> {
  const { prefix } = type;
  const highest = () => fetchHighestNumber(session, scope, prefix);
  let number =
    (scope.kind === "OBJECT"
      ? await fetchNextNumberOfType(session, type.code)
      : null) ?? (await highest()) + 1;
  for (let attempt = 1; ; attempt++) {
    try {
      return await create(prefix + number);
    } catch (error) {
      if (!isTakenCode(error) || attempt === MAX_ATTEMPTS) throw error;
      // The service counts only one type, but others can have its prefix.
      number = Math.max(number, attempt === 1 ? await highest() : 0) + 1;
    }
  }
}

/**
 * Creates an object or a collection, with everything or not at all. Without a
 * code, it gets the next one as in the ELN (decision 16).
 *
 * @returns Why it was not created, if the user can do something about it
 * @throws OpenbisError `session` or `server`
 */
export async function createTypedEntity(
  session: OpenbisSession,
  kind: TypedCreatableKind,
  creation: EntityCreation,
): Promise<EntityCreationResult> {
  const { typeCode, placeId, parents = [], children = [] } = creation;
  const code = normalizeEntityCode(creation.code ?? "");
  const codeError = validateEntityCode(code);
  if (codeError) return { ok: false, codeError };

  const [found, place] = await Promise.all([
    fetchEntityType(session, kind, typeCode),
    fetchPlace(session, kind, placeId),
  ]);
  if (!found)
    return { ok: false, formError: `There is no type ${typeCode} any more.` };
  if (!place)
    return {
      ok: false,
      formError: `The ${kind === "OBJECT" ? "project or collection" : "project"} does not exist, or you may not see it.`,
    };

  const { type, assignments } = found;
  const cleaned = cleanRichText(
    assignments,
    Object.fromEntries(
      Object.entries(creation.properties).filter(
        ([, value]) => !isEmptyRawValue(value),
      ),
    ),
  );
  if (cleaned.propertyErrors)
    return { ok: false, propertyErrors: cleaned.propertyErrors };

  const { project, space, collectionId } = place;
  const fields = {
    typeId: toTypeId(kind, type.code),
    properties: cleaned.values,
    ...(kind === "COLLECTION" && {
      projectId: toPermId("PROJECT", project.permId),
    }),
    ...(kind === "OBJECT" && {
      // openBIS adds the project of a collection itself, if the server has
      // objects in projects. The space it demands.
      spaceId: toPermId("SPACE", space.permId),
      ...(collectionId
        ? { experimentId: toPermId("COLLECTION", collectionId) }
        : { projectId: toPermId("PROJECT", project.permId) }),
      parentIds: parents.map((id) => toPermId("OBJECT", id)),
      childIds: children.map((id) => toPermId("OBJECT", id)),
    }),
  };
  const create = (newCode: string) =>
    sendCreation(session, kind, newCode, fields);
  try {
    if (code) return await create(code);
    return await withGeneratedCode(
      session,
      { kind, spaceCode: space.code, projectId: project.permId },
      {
        code: type.code,
        prefix: type.generatedCodePrefix ?? collectionCodePrefix(project.code),
      },
      create,
    );
  } catch (error) {
    if (isTakenCode(error))
      return {
        ok: false,
        codeError: code
          ? takenCodeError(kind, code)
          : "openBIS found no free code. Enter one.",
      };
    return toSaveFailure(error, {
      // An error can be about a property without a value, too.
      ...Object.fromEntries(
        assignments.map(({ propertyType }) => [propertyType.code, null]),
      ),
      ...cleaned.values,
    });
  }
}

/**
 * Creates a space or a project. They have a description instead of
 * properties, and openBIS generates no codes for them.
 */
async function createDescribed(
  session: OpenbisSession,
  kind: "SPACE" | "PROJECT",
  creation: SpaceCreation,
  fields: Record<string, unknown>,
  send = sendCreation,
): Promise<EntityCreationResult> {
  const code = normalizeEntityCode(creation.code);
  const codeError = code ? validateEntityCode(code) : "Required";
  if (codeError) return { ok: false, codeError };
  const cleaned = cleanRichText(
    DESCRIPTION_PROPERTY.assignments,
    toDescriptionValues(creation.description || null),
  );
  if (cleaned.propertyErrors)
    return {
      ok: false,
      formError: Object.values(cleaned.propertyErrors).join("\n"),
    };
  try {
    return await send(session, kind, code, {
      ...fields,
      description: cleaned.values[DESCRIPTION_PROPERTY.code],
    });
  } catch (error) {
    return isTakenCode(error)
      ? { ok: false, codeError: takenCodeError(kind, code) }
      : toSaveFailure(error, {});
  }
}

/** Creates a space. The user is its administrator afterwards. */
export const createSpace = (
  session: OpenbisSession,
  { inventory, ...creation }: SpaceCreation,
) =>
  createDescribed(
    session,
    "SPACE",
    creation,
    {},
    inventory &&
      (async (_session, _kind, code, fields) => {
        await sendInventorySpace(session, { code, ...fields }, inventory);
        // For spaces, the code is the permId.
        return { ok: true, permId: code as OpenbisPermId, code };
      }),
  );

/** Creates a project. */
export async function createProject(
  session: OpenbisSession,
  { placeId, ...creation }: ProjectCreation,
): Promise<EntityCreationResult> {
  const space = parseEntityHref(placeId);
  if (space?.kind !== "SPACE")
    return { ok: false, formError: "The space does not exist." };
  return createDescribed(session, "PROJECT", creation, {
    spaceId: toPermId("SPACE", space.id),
  });
}
