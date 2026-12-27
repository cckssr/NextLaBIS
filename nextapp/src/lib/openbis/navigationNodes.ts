/** Entities as the side navigation shows them. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { NavigationNode } from "@/lib/navigation/model";
import type {
  DataSetDto,
  ExperimentDto,
  ProjectDto,
  Ref,
  SampleDto,
  SpaceDto,
} from "./dto";
import type { DtoReader } from "./dtoReader";
import { NAMED_TYPE, PROPERTIES } from "./fetchOptions";
import { dto } from "./rpc";
import { toName, toRef } from "./toModel";

/** One is enough to know that there are some. */
const FIRST = { from: 0, count: 1 };

const ANY_PROJECT = dto("project.fetchoptions.ProjectFetchOptions", FIRST);
const ANY_COLLECTION = dto(
  "experiment.fetchoptions.ExperimentFetchOptions",
  FIRST,
);
const ANY_OBJECT = dto("sample.fetchoptions.SampleFetchOptions", FIRST);

/** What the functions below need, except for objects. */
export const NODE = {
  SPACE: dto("space.fetchoptions.SpaceFetchOptions", {
    projects: ANY_PROJECT,
    samples: ANY_OBJECT,
  }),
  PROJECT: dto("project.fetchoptions.ProjectFetchOptions", {
    experiments: ANY_COLLECTION,
    samples: ANY_OBJECT,
  }),
  COLLECTION: dto("experiment.fetchoptions.ExperimentFetchOptions", {
    type: NAMED_TYPE.COLLECTION,
    properties: PROPERTIES,
    samples: ANY_OBJECT,
  }),
  DATASET: dto("dataset.fetchoptions.DataSetFetchOptions", {
    type: NAMED_TYPE.DATASET,
    properties: PROPERTIES,
  }),
};

/** An object needs some of its relatives as well, so it can be extended. */
export const OBJECT_NODE_FIELDS = {
  type: NAMED_TYPE.OBJECT,
  properties: PROPERTIES,
};

const hasAny = (...relations: (unknown[] | null)[]) =>
  relations.some((related) => related !== null && related.length > 0);

type EntityDto = SpaceDto | ProjectDto | ExperimentDto | SampleDto | DataSetDto;

function toNode(
  reader: DtoReader,
  kind: OpenbisEntityKind,
  dto: EntityDto,
  more: Pick<NavigationNode, "name" | "hasChildren" | "section">,
): NavigationNode {
  const { permId, code } = toRef(reader, kind, dto);
  return {
    kind,
    permId,
    code,
    registrationDate: new Date(dto.registrationDate),
    modificationDate: new Date(dto.modificationDate),
    ...more,
  };
}

export function toSpaceNode(
  reader: DtoReader,
  ref: Ref<SpaceDto>,
  isInventory: (code: string) => boolean,
): NavigationNode {
  const dto = reader.read(ref);
  return toNode(reader, "SPACE", dto, {
    name: null,
    hasChildren: hasAny(dto.projects, dto.samples),
    section: isInventory(dto.code) ? "INVENTORY" : "LAB_NOTEBOOK",
  });
}

export function toProjectNode(
  reader: DtoReader,
  ref: Ref<ProjectDto>,
): NavigationNode {
  const dto = reader.read(ref);
  return toNode(reader, "PROJECT", dto, {
    name: null,
    hasChildren: hasAny(dto.experiments, dto.samples),
  });
}

export function toCollectionNode(
  reader: DtoReader,
  ref: Ref<ExperimentDto>,
): NavigationNode {
  const dto = reader.read(ref);
  return toNode(reader, "COLLECTION", dto, {
    name: toName(reader, dto),
    hasChildren: hasAny(dto.samples),
  });
}

/** @param hasChildren Only those in the same place count, see `objectPlace` */
export function toObjectNode(
  reader: DtoReader,
  ref: Ref<SampleDto>,
  hasChildren: boolean | undefined,
): NavigationNode {
  const dto = reader.read(ref);
  return toNode(reader, "OBJECT", dto, {
    name: toName(reader, dto),
    hasChildren,
  });
}

export function toDatasetNode(
  reader: DtoReader,
  ref: Ref<DataSetDto>,
): NavigationNode {
  const dto = reader.read(ref);
  return toNode(reader, "DATASET", dto, {
    name: toName(reader, dto),
    hasChildren: false,
  });
}
