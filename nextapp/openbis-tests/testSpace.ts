import type { TaggableKind } from "@/lib/entities/tags";
import type { SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { createEntity, findDataStore } from "../openbis-seed/seedOpenbis";

const REASON = "Test of NextLaBIS";

/** Tests that write run only if this is set. */
export const mayWrite = process.env.OPENBIS_TEST_WRITE === "1";

/** A space of its own for the tests of one file, which they can fill. */
export interface TestSpace {
  code: string;
  /** permId of its project `PROJECT`. */
  projectId: string;
  /** Deletes the space with everything in it. */
  remove: () => Promise<void>;
}

/** Deleted in this order. Datasets and objects first go to the trash. */
const CONTENT = [
  ["DataSets", "dataset", "DataSet"],
  ["Samples", "sample", "Sample"],
  ["Experiments", "experiment", "Experiment"],
  ["Projects", "project", "Project"],
] as const;

/** Deletes a space with everything in it. */
export async function removeSpace(session: OpenbisSession, code: string) {
  const inSpace = dto("space.search.SpaceSearchCriteria", {
    criteria: [
      dto("common.search.CodeSearchCriteria", {
        fieldName: "code",
        fieldType: "ATTRIBUTE",
        fieldValue: dto("common.search.StringEqualToValue", { value: code }),
      }),
    ],
  });
  const inProject = dto("project.search.ProjectSearchCriteria", {
    criteria: [inSpace],
  });
  const inCollection = dto("experiment.search.ExperimentSearchCriteria", {
    criteria: [inProject],
  });
  const inObject = dto("sample.search.SampleSearchCriteria", {
    criteria: [inSpace],
  });
  for (const [methods, area, name] of CONTENT) {
    const criteria =
      area === "dataset"
        ? { operator: "OR", criteria: [inObject, inCollection] }
        : { criteria: [area === "experiment" ? inProject : inSpace] };
    const found = await callOpenbis<
      SearchResultDto<{ permId: number | { permId: string } }>
    >(session, `search${methods}`, [
      dto(`${area}.search.${name}SearchCriteria`, criteria),
      dto(`${area}.fetchoptions.${name}FetchOptions`),
    ]);
    if (found.objects.length === 0) continue;
    const reader = createDtoReader(found);
    const deletion = await callOpenbis(session, `delete${methods}`, [
      found.objects.map((ref) =>
        dto(`${area}.id.${name}PermId`, {
          permId: reader.read(reader.read(ref).permId).permId,
        }),
      ),
      dto(`${area}.delete.${name}DeletionOptions`, { reason: REASON }),
    ]);
    if (deletion) await callOpenbis(session, "confirmDeletions", [[deletion]]);
  }
  await callOpenbis(session, "deleteSpaces", [
    [dto("space.id.SpacePermId", { permId: code })],
    dto("space.delete.SpaceDeletionOptions", { reason: REASON }),
  ]);
}

/** Creates `NLB_TEST_<name>_<time>` with the project `PROJECT`. */
export async function createTestSpace(
  session: OpenbisSession,
  name: string,
): Promise<TestSpace> {
  const code = `NLB_TEST_${name}_${Date.now()}`;
  await callOpenbis(session, "createSpaces", [
    [dto("space.create.SpaceCreation", { code })],
  ]);
  const [{ permId: projectId }] = await callOpenbis<{ permId: string }[]>(
    session,
    "createProjects",
    [
      [
        dto("project.create.ProjectCreation", {
          code: "PROJECT",
          spaceId: dto("space.id.SpacePermId", { permId: code }),
        }),
      ],
    ],
  );
  return { code, projectId, remove: () => removeSpace(session, code) };
}

/** Identifiers of what an entity is in, besides the project `PROJECT`. */
export interface TestPlace {
  collection?: string;
  object?: string;
}

/**
 * Creates an entity without properties, of a type every server has, in the
 * project `PROJECT` of a space.
 *
 * @returns Its permId
 */
export async function createSimple(
  session: OpenbisSession,
  space: string,
  { kind, code, ...place }: { kind: TaggableKind; code: string } & TestPlace,
): Promise<string> {
  return createEntity(
    session,
    {
      kind,
      typeCode: "UNKNOWN",
      properties: {},
      // The code of a dataset is unique on the whole server.
      code: kind === "DATASET" ? `${space}_${code}` : code,
      identifier: "",
      space,
      project: `/${space}/PROJECT`,
      parents: [],
      components: [],
      tags: [],
      computed: {},
      ...place,
    },
    await findDataStore(session),
  );
}
