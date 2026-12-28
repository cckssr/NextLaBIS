// Mock data provider for freezing and tagging entities
// Without an openBIS server, the changes stay in the memory of the server

import { setMockFrozen, setMockTags } from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockProjects,
  getMockSpaces,
} from "@/lib/mocks/mockEntities";
import type {
  OpenbisEntity,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { FreezeFlag } from "./freezeState";
import {
  applyTagPatch,
  uniqueTags,
  validateTag,
  type TaggableKind,
  type TagPatch,
} from "./tags";

const taggable = () => [
  ...getMockCollections(),
  ...getMockObjects(),
  ...getMockDatasets(),
];

function find<T extends OpenbisEntity>(
  entities: readonly T[],
  kind: OpenbisEntityKind,
  permId: string,
): T {
  const entity = entities.find((e) => e.kind === kind && e.permId === permId);
  if (!entity) throw new OpenbisError("notFound", `No entity ${permId}`);
  return entity;
}

/** See `freezeEntity`. */
export function freezeEntityMock(
  kind: OpenbisEntityKind,
  permId: string,
  flags: readonly FreezeFlag[],
): void {
  const entity = find<OpenbisEntity>(
    [
      ...getMockSpaces().map(({ space }) => space),
      ...getMockProjects(),
      ...taggable(),
    ],
    kind,
    permId,
  );
  setMockFrozen(entity, flags);
}

/** See `changeTags`. */
export function changeTagsMock(
  kind: TaggableKind,
  permId: string,
  patch: TagPatch,
): void {
  const entity = find(taggable(), kind, permId);
  const error = patch.add.map(validateTag).find((text) => text !== null);
  if (error) throw new OpenbisError("validation", error);
  setMockTags(entity, applyTagPatch(entity.tags ?? [], patch));
}

/** See `getOwnTags`. */
export const getOwnTagsMock = (): string[] =>
  uniqueTags(taggable().flatMap(({ tags }) => tags ?? []));
