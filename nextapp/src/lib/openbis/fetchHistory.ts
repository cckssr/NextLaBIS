import type {
  HistoryEntry,
  HistoryKind,
  HistoryRelation,
  StoredHistory,
} from "@/lib/history/model";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type {
  PropertyTypeDefinition,
  RawPropertyScalar,
} from "@/lib/properties/model";
import type {
  DataSetDto,
  ExperimentDto,
  HistoryEntryDto,
  ProjectDto,
  SampleDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { PAGE_TYPE, PERSON, PROPERTIES } from "./fetchOptions";
import { parseJson } from "./parseJson";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toAssignments, toName, toPerson } from "./toModel";

const HISTORY = {
  registrator: PERSON,
  history: dto("history.fetchoptions.HistoryEntryFetchOptions", {
    author: PERSON,
  }),
};

/** The properties are only for the name. */
const FETCH_OPTIONS: Record<HistoryKind, unknown> = {
  PROJECT: dto("project.fetchoptions.ProjectFetchOptions", HISTORY),
  COLLECTION: dto("experiment.fetchoptions.ExperimentFetchOptions", {
    ...HISTORY,
    type: PAGE_TYPE.COLLECTION,
    properties: PROPERTIES,
  }),
  OBJECT: dto("sample.fetchoptions.SampleFetchOptions", {
    ...HISTORY,
    type: PAGE_TYPE.OBJECT,
    properties: PROPERTIES,
  }),
  DATASET: dto("dataset.fetchoptions.DataSetFetchOptions", {
    ...HISTORY,
    type: PAGE_TYPE.DATASET,
    properties: PROPERTIES,
  }),
};

type Relations = Record<
  string,
  { relation: HistoryRelation; kind: OpenbisEntityKind }
>;

const relatives = (kind: "OBJECT" | "DATASET"): Relations => ({
  PARENT: { relation: "parent", kind },
  CHILD: { relation: "child", kind },
  CONTAINER: { relation: "container", kind },
  COMPONENT: { relation: "component", kind },
});

/**
 * What the relation types of openBIS mean for each kind. Of the places an
 * entity is in, openBIS stores only the closest one.
 */
const RELATIONS: Record<HistoryKind, Relations> = {
  PROJECT: {
    SPACE: { relation: "place", kind: "SPACE" },
    EXPERIMENT: { relation: "content", kind: "COLLECTION" },
    SAMPLE: { relation: "content", kind: "OBJECT" },
  },
  COLLECTION: {
    PROJECT: { relation: "place", kind: "PROJECT" },
    SAMPLE: { relation: "content", kind: "OBJECT" },
    DATA_SET: { relation: "dataset", kind: "DATASET" },
  },
  OBJECT: {
    SPACE: { relation: "place", kind: "SPACE" },
    PROJECT: { relation: "place", kind: "PROJECT" },
    EXPERIMENT: { relation: "place", kind: "COLLECTION" },
    DATA_SET: { relation: "dataset", kind: "DATASET" },
    ...relatives("OBJECT"),
  },
  DATASET: {
    EXPERIMENT: { relation: "place", kind: "COLLECTION" },
    SAMPLE: { relation: "place", kind: "OBJECT" },
    ...relatives("DATASET"),
  },
};

function parseList(text: string): RawPropertyScalar[] | null {
  try {
    const list: unknown = parseJson(text);
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/**
 * The history has every value as text, in part with more in it than the
 * properties of an entity have: `RED [COLOR]` for a vocabulary term,
 * `WATER [MATERIAL_TYPE]` for a material, and arrays as JSON.
 */
function toRawValue(
  text: string,
  propertyType: PropertyTypeDefinition | undefined,
): RawPropertyScalar | RawPropertyScalar[] {
  switch (propertyType?.dataType) {
    case "CONTROLLEDVOCABULARY":
      return text.replace(/ \[[^[\]]*\]$/, "");
    case "MATERIAL":
      return text.replace(/ \[([^[\]]*)\]$/, " ($1)");
    case "ARRAY_INTEGER":
    case "ARRAY_REAL":
    case "ARRAY_STRING":
    case "ARRAY_TIMESTAMP":
      return parseList(text) ?? text;
    default:
      return text;
  }
}

function toEntry(
  reader: DtoReader,
  dto: HistoryEntryDto,
  relations: Relations,
  types: ReadonlyMap<string, PropertyTypeDefinition>,
): HistoryEntry[] {
  const common = {
    from: dto.validFrom,
    to: dto.validTo,
    author: toPerson(reader, dto.author) ?? null,
  };
  if (dto.propertyName !== undefined) {
    const { propertyName: code, propertyValue } = dto;
    if (propertyValue == null) return [];
    const value = toRawValue(propertyValue, types.get(code));
    return [{ ...common, type: "value", code, value }];
  }
  const known = relations[dto.relationType ?? ""];
  if (!known || dto.relatedObjectId === undefined) return [];
  const { permId } = reader.read(dto.relatedObjectId);
  return [
    {
      ...common,
      type: "link",
      relation: known.relation,
      entity: { kind: known.kind, permId },
    },
  ];
}

/**
 * Loads the history of an entity as openBIS keeps it. Links to entities the
 * user may not see are missing without a hint.
 *
 * @returns `null` if the entity does not exist or the user may not see it
 */
export async function fetchHistory(
  session: OpenbisSession,
  kind: HistoryKind,
  permId: string,
): Promise<StoredHistory | null> {
  const result = await callOpenbis<
    Record<string, ProjectDto | ExperimentDto | SampleDto | DataSetDto>
  >(session, ENTITY_REQUESTS[kind].get, [
    [toPermId(kind, permId)],
    FETCH_OPTIONS[kind],
  ]);
  const [entity] = Object.values(result);
  if (!entity) return null;

  const reader = createDtoReader(result);
  const hasType = "type" in entity;
  const assignments = hasType ? toAssignments(reader, entity.type) : [];
  const types = new Map(
    assignments.map(({ propertyType }) => [propertyType.code, propertyType]),
  );
  return {
    kind,
    permId,
    code: entity.code,
    name: hasType ? toName(reader, entity) : null,
    registrationDate: new Date(entity.registrationDate),
    registrator: toPerson(reader, entity.registrator) ?? null,
    frozen: entity.frozen,
    assignments,
    entries: (entity.history ?? []).flatMap((ref) =>
      toEntry(reader, reader.read(ref), RELATIONS[kind], types),
    ),
  };
}
