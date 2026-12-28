import type {
  EntityRef,
  OpenbisEntity,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import type { CreatableKind, EntityPlace } from "./newEntity";

/** Kinds that can get another place: the same ones that can be created. */
export type MovableKind = CreatableKind;

/** Names a place; a permId alone is unique only within a kind. */
export type PlaceRef = Pick<EntityPlace, "kind" | "permId">;

/** What each kind can be in. */
export const PLACE_KINDS: Record<MovableKind, readonly PlaceRef["kind"][]> = {
  PROJECT: ["SPACE"],
  COLLECTION: ["PROJECT"],
  OBJECT: ["PROJECT", "COLLECTION"],
};

export type MovableEntity = Extract<OpenbisEntity, { kind: MovableKind }>;

export const isMovableKind = (kind: OpenbisEntityKind): kind is MovableKind =>
  kind in PLACE_KINDS;

export const isMovable = (entity: OpenbisEntity): entity is MovableEntity =>
  isMovableKind(entity.kind);

type PlaceWithCode = EntityRef<PlaceRef["kind"]>;

/** What an entity is directly in; `null` for a space and a shared object. */
export function getPlaceOf(entity: MovableEntity): PlaceWithCode | null;
export function getPlaceOf(entity: OpenbisEntity): EntityRef | null;
export function getPlaceOf(entity: OpenbisEntity): EntityRef | null {
  switch (entity.kind) {
    case "SPACE":
      return null;
    case "PROJECT":
      return entity.space ?? null;
    case "COLLECTION":
      return entity.project ?? null;
    case "OBJECT":
      return entity.collection ?? entity.project ?? entity.space ?? null;
    case "DATASET":
      return entity.object ?? entity.collection ?? null;
  }
}
