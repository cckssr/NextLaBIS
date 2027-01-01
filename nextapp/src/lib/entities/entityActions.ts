/** Actions that change an entity at once, without the edit mode of its page. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { EntityPlace } from "./newEntity";
import type { MovableKind, PlaceRef } from "./movePlace";
import type { FreezeScope } from "./freezeState";
import type { TaggableKind, TagPatch } from "./tags";

/** What the user may do with an entity as a whole. */
export interface ActionRights {
  /** Also `false` if there is nothing left to freeze. */
  canFreeze: boolean;
  /** Freeze only the files of the entity itself. */
  canFreezeFiles: boolean;
  /** Also `false` for a kind that cannot be moved. */
  canMove: boolean;
  canDelete: boolean;
}

/** Why an action failed, in words for the user. */
export interface ActionFailure {
  ok: false;
  error: string;
  /** Leads to the entry in the log of the server. */
  errorCode?: string;
}

export type EntityActionResult = { ok: true } | ActionFailure;

/**
 * Freezes an entity for good, but not what is in it.
 *
 * @param scope The flags that are locked besides the entity itself, or only
 *   its files. Flags that are set already stay, also if they are missing here
 */
export type FreezeEntity = (
  kind: OpenbisEntityKind,
  permId: string,
  scope: FreezeScope,
) => Promise<EntityActionResult>;

/** Changes the tags the user has on an entity. New tags are created. */
export type ChangeTags = (
  kind: TaggableKind,
  permId: string,
  patch: TagPatch,
) => Promise<EntityActionResult>;

/**
 * Moves an entity to another place. What is in a project or collection goes
 * along, and so do the datasets of an object, but not its children and
 * components.
 */
export type MoveEntity = (
  kind: MovableKind,
  permId: string,
  place: PlaceRef,
) => Promise<EntityActionResult>;

/** Loads where the user can move an entity of a kind. */
export type LoadMovePlaces = (kind: MovableKind) => Promise<EntityPlace[]>;

/** `deletionId` brings the entity back; `null` if it is gone for good. */
export type DeletionResult =
  { ok: true; deletionId: string | null } | ActionFailure;

/**
 * Deletes an entity: collections, objects, and datasets go to the trash with
 * what belongs to them, projects and spaces are gone for good.
 */
export type DeleteEntity = (
  kind: OpenbisEntityKind,
  permId: string,
  reason: string,
) => Promise<DeletionResult>;

/** Brings everything back that deletions moved to the trash: all or nothing. */
export type RestoreDeletion = (
  ...deletionIds: string[]
) => Promise<EntityActionResult>;

/** Loads all tags of the user in alphabetical order. */
export type LoadOwnTags = () => Promise<string[]>;
