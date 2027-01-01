// Mock data provider for moving and deleting entities
// Without an openBIS server, the changes stay in the memory of the server

import { openProjects } from "@/lib/collections/newCollectionProvider";
import {
  addMockDeletion,
  entityKey,
  ownsDeletion,
  setMockPlace,
  trash,
  undoMockDeletion,
} from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockProjects,
  getMockSpaces,
} from "@/lib/mocks/mockEntities";
import { toPlace } from "@/lib/mocks/newEntityChecks";
import type {
  EntityRef,
  OpenbisDataset,
  OpenbisEntity,
  OpenbisEntityKind,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";
import { openPlaces } from "@/lib/objects/newObjectProvider";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { openSpaces } from "@/lib/projects/newProjectProvider";
import { isTrashKind } from "@/lib/trash/trash";
import { isDeletedForGood } from "./deletion";
import { getPlaceOf, type MovableKind, type PlaceRef } from "./movePlace";
import type { EntityPlace } from "./newEntity";

const OPEN_PLACES = {
  PROJECT: openSpaces,
  COLLECTION: openProjects,
  OBJECT: openPlaces,
};

const LOAD = {
  SPACE: getMockSpaces,
  PROJECT: getMockProjects,
  COLLECTION: getMockCollections,
  OBJECT: getMockObjects,
  DATASET: getMockDatasets,
};

const refuse = (reason: string) => new OpenbisError("conflict", reason);

function find(kind: OpenbisEntityKind, permId: string): OpenbisEntity {
  const entity = LOAD[kind]().find((e) => e.permId === permId);
  if (!entity) throw new OpenbisError("notFound", `No entity ${permId}`);
  return entity;
}

const isIn = (place: PlaceRef) => (entity: OpenbisEntity) => {
  const ref = getPlaceOf(entity);
  return ref?.kind === place.kind && ref.permId === place.permId;
};

/** What an entity is in has to allow it to leave, unless it lies in the space. */
function checkOwnerIsOpen(entity: OpenbisEntity): void {
  const ref: EntityRef | null = getPlaceOf(entity);
  const owner = ref && find(ref.kind, ref.permId);
  const isLocked =
    (entity.kind === "PROJECT" &&
      owner?.kind === "SPACE" &&
      owner.frozenForProjects) ||
    (entity.kind === "COLLECTION" &&
      owner?.kind === "PROJECT" &&
      owner.frozenForCollections) ||
    (entity.kind === "OBJECT" &&
      owner !== null &&
      "frozenForObjects" in owner &&
      owner.frozenForObjects) ||
    (entity.kind === "DATASET" &&
      owner !== null &&
      "frozenForDatasets" in owner &&
      owner.frozenForDatasets);
  if (isLocked) throw refuse(`Not possible, because ${owner?.code} is frozen.`);
}

/** See `getMovePlaces`. */
export const getMovePlacesMock = (kind: MovableKind): EntityPlace[] =>
  OPEN_PLACES[kind]().map(toPlace);

/** See `moveEntity`. */
export function moveEntityMock(
  kind: MovableKind,
  permId: string,
  place: PlaceRef,
): void {
  const entity = find(kind, permId);
  const target = getMovePlacesMock(kind).find(
    (p) => p.kind === place.kind && p.permId === place.permId,
  );
  if (!target) throw refuse("The new place is frozen or does not exist.");
  checkOwnerIsOpen(entity);

  // The codes of all objects in a project differ, also between collections.
  const projectOf = (id: string) =>
    getMockCollections().find((c) => c.permId === id)?.project?.permId;
  const isTaken = LOAD[kind]().some((other) => {
    if (other.permId === permId || other.code !== entity.code) return false;
    if (other.kind !== "OBJECT") return isIn(place)(other);
    return (
      other.project?.permId ===
      (place.kind === "COLLECTION" ? projectOf(place.permId) : place.permId)
    );
  });
  if (isTaken) throw refuse(`The code ${entity.code} is taken there already.`);
  setMockPlace(entity, place);
}

/** An object or dataset with its components, and theirs. */
function withComponents<T extends OpenbisObject | OpenbisDataset>(
  entity: T,
  all: readonly T[],
): T[] {
  const ids = new Set(entity.components?.map(({ permId }) => permId));
  return [
    entity,
    ...all
      .filter(({ permId }) => ids.has(permId))
      .flatMap((component) => withComponents(component, all)),
  ];
}

/** What goes to the trash together with an entity, and itself. */
function collectDeleted(entity: OpenbisEntity): OpenbisEntity[] {
  const datasets = getMockDatasets();
  if (entity.kind === "DATASET") return withComponents(entity, datasets);

  const all = getMockObjects();
  const objects = (
    entity.kind === "OBJECT"
      ? [entity]
      : all.filter((o) => o.collection?.permId === entity.permId)
  ).flatMap((object) => withComponents(object, all));
  const ids = new Set<string>([entity, ...objects].map((e) => e.permId));
  return [
    entity,
    ...objects,
    ...datasets.filter(
      ({ object, collection }) =>
        ids.has(object?.permId ?? "") || ids.has(collection?.permId ?? ""),
    ),
  ];
}

/** See `deleteEntity`. */
export function deleteEntityMock(
  kind: OpenbisEntityKind,
  permId: string,
  reason = "",
): string | null {
  const entity = find(kind, permId);
  checkOwnerIsOpen(entity);
  const isFinal = isDeletedForGood(kind);
  if (isFinal) {
    const content = [
      ...getMockProjects(),
      ...getMockCollections(),
      ...getMockObjects(),
    ];
    if (content.some(isIn({ kind, permId } as PlaceRef)))
      throw refuse("It is not empty. Delete what is in it first.");
  }
  const deleted = isFinal ? [entity] : collectDeleted(entity);
  const frozen = deleted.find((e) => e.frozen);
  if (frozen) throw refuse(`Not possible, because ${frozen.code} is frozen.`);
  const id = addMockDeletion(deleted);
  if (!isTrashKind(kind)) return null;

  const count = (counted: OpenbisEntityKind) =>
    deleted.filter((e) => e !== entity && e.kind === counted).length;
  const container = "container" in entity ? entity.container : null;
  trash.set(id, {
    entry: {
      id,
      reason,
      date: new Date(),
      deleted: [
        {
          kind,
          permId: entity.permId,
          identifier:
            "identifier" in entity
              ? (entity.identifier ?? entity.code)
              : entity.code,
          typeCode: "type" in entity ? (entity.type?.code ?? "") : "",
        },
      ],
      contents: {
        COLLECTION: count("COLLECTION"),
        OBJECT: count("OBJECT"),
        DATASET: count("DATASET"),
      },
      canDeleteForGood: true,
    },
    owners: [getPlaceOf(entity), container].flatMap((ref) =>
      ref ? entityKey(ref) : [],
    ),
  });
  return id;
}

/** See `restoreDeletion`. */
export function restoreDeletionMock(...ids: string[]): void {
  const unknown = ids.find((id) => !trash.has(id));
  if (unknown) throw new OpenbisError("notFound", `No deletion ${unknown}`);
  const isBlocked = [...trash.keys()].some(
    (other) =>
      !ids.includes(other) && ids.some((id) => ownsDeletion(other, id)),
  );
  if (isBlocked)
    throw refuse(
      "It belongs to something else in the trash. Restore both together.",
    );
  ids.forEach(undoMockDeletion);
}
