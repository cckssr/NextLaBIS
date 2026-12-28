/** Actions that change an entity at once, without the edit mode of its page. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { FreezeFlag } from "./freezeState";
import type { TaggableKind, TagPatch } from "./tags";

/** Done, or why not, in words for the user. */
export type EntityActionResult = { ok: true } | { ok: false; error: string };

/**
 * Freezes an entity for good, but not what is in it.
 *
 * @param flags What is locked besides the entity itself. Flags that are set
 *   already stay, also if they are missing here
 */
export type FreezeEntity = (
  kind: OpenbisEntityKind,
  permId: string,
  flags: FreezeFlag[],
) => Promise<EntityActionResult>;

/** Changes the tags the user has on an entity. New tags are created. */
export type ChangeTags = (
  kind: TaggableKind,
  permId: string,
  patch: TagPatch,
) => Promise<EntityActionResult>;

/** Loads all tags of the user in alphabetical order. */
export type LoadOwnTags = () => Promise<string[]>;
