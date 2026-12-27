import type { WithName } from "@/lib/entities/model";
import type { EntityRef, OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type {
  DataSetDto,
  ExperimentDto,
  ProjectDto,
  Ref,
  SampleDto,
  SpaceDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { NAMED_TYPE, PROPERTIES } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toName, toRef } from "./toModel";

type Path = WithName<EntityRef>[];

/** How to load an entity of each kind with the levels above it. */
const SPACE = dto("space.fetchoptions.SpaceFetchOptions");
const PROJECT = dto("project.fetchoptions.ProjectFetchOptions", {
  space: SPACE,
});
const COLLECTION = dto("experiment.fetchoptions.ExperimentFetchOptions", {
  type: NAMED_TYPE.COLLECTION,
  properties: PROPERTIES,
  project: PROJECT,
});
const OBJECT = dto("sample.fetchoptions.SampleFetchOptions", {
  type: NAMED_TYPE.OBJECT,
  properties: PROPERTIES,
  space: SPACE,
  project: PROJECT,
  experiment: COLLECTION,
});
const DATASET = dto("dataset.fetchoptions.DataSetFetchOptions", {
  type: NAMED_TYPE.DATASET,
  properties: PROPERTIES,
  sample: OBJECT,
  experiment: COLLECTION,
});

// Each function returns the levels down to its entity, from the top. Levels
// the entity does not have are missing. Spaces and projects have no name.

function spacePath(reader: DtoReader, ref: Ref<SpaceDto> | null): Path {
  return ref === null ? [] : [{ ...toRef(reader, "SPACE", ref), name: null }];
}

function projectPath(reader: DtoReader, ref: Ref<ProjectDto> | null): Path {
  if (ref === null) return [];
  return [
    ...spacePath(reader, reader.read(ref).space),
    { ...toRef(reader, "PROJECT", ref), name: null },
  ];
}

function collectionPath(
  reader: DtoReader,
  ref: Ref<ExperimentDto> | null,
): Path {
  if (ref === null) return [];
  const dto = reader.read(ref);
  return [
    ...projectPath(reader, dto.project),
    { ...toRef(reader, "COLLECTION", dto), name: toName(reader, dto) },
  ];
}

function objectPath(reader: DtoReader, ref: Ref<SampleDto>): Path {
  const dto = reader.read(ref);
  // The collection first: the object can lack the project its collection has.
  const above = [
    collectionPath(reader, dto.experiment),
    projectPath(reader, dto.project),
    spacePath(reader, dto.space),
  ].find((path) => path.length > 0);
  return [
    ...(above ?? []),
    { ...toRef(reader, "OBJECT", dto), name: toName(reader, dto) },
  ];
}

/** A dataset belongs to an object, a collection, or both. */
function datasetPath(reader: DtoReader, dto: DataSetDto): Path {
  return [
    ...(dto.sample === null
      ? collectionPath(reader, dto.experiment)
      : objectPath(reader, dto.sample)),
    { ...toRef(reader, "DATASET", dto), name: toName(reader, dto) },
  ];
}

/** Request and reader for each kind. */
const KINDS = {
  SPACE: ["getSpaces", "space.id.SpacePermId", SPACE, spacePath],
  PROJECT: ["getProjects", "project.id.ProjectPermId", PROJECT, projectPath],
  COLLECTION: [
    "getExperiments",
    "experiment.id.ExperimentPermId",
    COLLECTION,
    collectionPath,
  ],
  OBJECT: ["getSamples", "sample.id.SamplePermId", OBJECT, objectPath],
  DATASET: ["getDataSets", "dataset.id.DataSetPermId", DATASET, datasetPath],
} as const;

/**
 * Loads the entities above an entity and the entity itself, from the top.
 * Levels it does not have are missing.
 *
 * @param permId For a space its code
 * @returns An empty list if the entity does not exist or the user may not see
 *   it
 */
export async function fetchEntityPath(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
): Promise<Path> {
  const [method, idType, fetchOptions, toPath] = KINDS[kind];
  const result = await callOpenbis<Record<string, never>>(session, method, [
    [dto(idType, { permId })],
    fetchOptions,
  ]);
  const [entity] = Object.values(result);
  return entity ? toPath(createDtoReader(result), entity) : [];
}
