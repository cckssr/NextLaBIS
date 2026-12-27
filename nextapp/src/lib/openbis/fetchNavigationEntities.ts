import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { NavigationNode } from "@/lib/navigation/model";
import type { EntityPageId } from "@/lib/utils/entityHref";
import type {
  DataSetDto,
  ExperimentDto,
  ProjectDto,
  SampleDto,
  SpaceDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { fetchInventorySpaces } from "./fetchInventorySpaces";
import {
  NODE,
  OBJECT_NODE_FIELDS,
  toCollectionNode,
  toDatasetNode,
  toObjectNode,
  toProjectNode,
  toSpaceNode,
} from "./navigationNodes";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

const OBJECT = dto("sample.fetchoptions.SampleFetchOptions", {
  ...OBJECT_NODE_FIELDS,
  children: dto("sample.fetchoptions.SampleFetchOptions", {
    from: 0,
    count: 1,
  }),
});

async function fetchByIds<T>(
  session: OpenbisSession,
  method: string,
  idType: string,
  ids: string[],
  fetchOptions: unknown,
  toNode: (reader: DtoReader, dto: T) => NavigationNode,
): Promise<NavigationNode[]> {
  const answer = await callOpenbis<Record<string, T>>(session, method, [
    ids.map((permId) => dto(idType, { permId })),
    fetchOptions,
  ]);
  const reader = createDtoReader(answer);
  return Object.values(answer).map((entity) => toNode(reader, entity));
}

/** How to load the entities of each kind by their ids. */
const LOAD: Record<
  OpenbisEntityKind,
  (session: OpenbisSession, ids: string[]) => Promise<NavigationNode[]>
> = {
  SPACE: async (session, ids) => {
    const isInventory = await fetchInventorySpaces(session);
    return fetchByIds<SpaceDto>(
      session,
      "getSpaces",
      "space.id.SpacePermId",
      ids,
      NODE.SPACE,
      (reader, dto) => toSpaceNode(reader, dto, isInventory),
    );
  },
  PROJECT: (session, ids) =>
    fetchByIds<ProjectDto>(
      session,
      "getProjects",
      "project.id.ProjectPermId",
      ids,
      NODE.PROJECT,
      toProjectNode,
    ),
  COLLECTION: (session, ids) =>
    fetchByIds<ExperimentDto>(
      session,
      "getExperiments",
      "experiment.id.ExperimentPermId",
      ids,
      NODE.COLLECTION,
      toCollectionNode,
    ),
  OBJECT: (session, ids) =>
    fetchByIds<SampleDto>(
      session,
      "getSamples",
      "sample.id.SamplePermId",
      ids,
      OBJECT,
      (reader, dto) =>
        // Children in other places are not below it, so some prove nothing.
        toObjectNode(reader, dto, dto.children?.length ? undefined : false),
    ),
  DATASET: (session, ids) =>
    fetchByIds<DataSetDto>(
      session,
      "getDataSets",
      "dataset.id.DataSetPermId",
      ids,
      NODE.DATASET,
      toDatasetNode,
    ),
};

/**
 * Loads entities by their ids, as the side navigation shows them.
 *
 * @returns In the same order, without those that do not exist or that the user
 *   may not see
 */
export async function fetchNavigationEntities(
  session: OpenbisSession,
  pages: readonly EntityPageId[],
): Promise<NavigationNode[]> {
  const idsByKind = Map.groupBy(pages, ({ kind }) => kind);
  const loaded = await Promise.all(
    [...idsByKind].map(([kind, ids]) =>
      LOAD[kind](
        session,
        ids.map(({ id }) => id),
      ),
    ),
  );
  const nodes = loaded.flat();
  return pages
    .map(({ kind, id }) =>
      nodes.find((node) => node.kind === kind && node.permId === id),
    )
    .filter((node) => node !== undefined);
}
