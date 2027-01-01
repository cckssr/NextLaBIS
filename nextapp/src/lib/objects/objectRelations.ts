/** The parents and children of an object while the user edits them. */
import { isExpiredDraft, type LocalDraft } from "@/lib/drafts/draftAge";
import type { RelationPatch } from "@/lib/entities/entityPatch";
import type { WithName } from "@/lib/entities/model";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import type { ObjectRelation, RelatedObject } from "./model";

/** Unsaved changes to the parents or the children of an object. */
export interface RelationChanges {
  /** Newest first. */
  added: RelatedObject[];
  /** permIds of linked objects. */
  removed: string[];
}

export const NO_RELATION_CHANGES: RelationChanges = { added: [], removed: [] };

const isUnchanged = ({ added, removed }: RelationChanges) =>
  added.length === 0 && removed.length === 0;

/** An object of a list, as a parent or child of another one. */
export function toRelatedObject(
  object: WithName<OpenbisObject>,
  relation?: ObjectRelation,
): RelatedObject {
  const { permId, identifier, code, type, name } = object;
  return {
    permId,
    identifier,
    code,
    objectTypeCode: type.code,
    name: name ?? undefined,
    // A link has two ends, and either can be frozen: this is the other one.
    locked:
      (relation === "parents" && object.frozenForChildren) ||
      (relation === "children" && object.frozenForParents),
  };
}

/** What is sent to openBIS; `undefined` without changes. */
export function toRelationPatch(
  changes: RelationChanges,
): RelationPatch | undefined {
  if (isUnchanged(changes)) return undefined;
  return {
    add: changes.added.map(({ permId }) => permId),
    remove: changes.removed,
  };
}

/** Raise when the format changes; drafts of other versions are ignored. */
export const RELATION_DRAFT_VERSION = 1;

/** Local draft of the changes to one relation of an object. */
export interface RelationDraft extends LocalDraft {
  version: typeof RELATION_DRAFT_VERSION;
  relation: RelationChanges;
}

/** Key of the draft of a relation, next to that of the properties. */
export const relationDraftKey = (draftKey: string, relation: ObjectRelation) =>
  `${draftKey}#${relation}`;

/** The changes as the draft holds them, `null` if there are none. */
export function toRelationDraft(
  changes: RelationChanges,
): Omit<RelationDraft, "savedAt"> | null {
  if (isUnchanged(changes)) return null;
  return { version: RELATION_DRAFT_VERSION, relation: changes };
}

/** Reads what a browser returned; `null` unless it is a usable draft. */
export function parseRelationDraft(
  stored: unknown,
  now: number,
): RelationDraft | null {
  if (typeof stored !== "object" || stored === null) return null;
  const draft = stored as Partial<RelationDraft>;
  if (
    draft.version !== RELATION_DRAFT_VERSION ||
    typeof draft.savedAt !== "number" ||
    !Array.isArray(draft.relation?.added) ||
    !Array.isArray(draft.relation.removed) ||
    isExpiredDraft(stored, now)
  ) {
    return null;
  }
  return draft as RelationDraft;
}

/**
 * The changes of a draft that still make sense for the objects linked now, or
 * `null` if none is left. Someone else can have made the same change.
 */
export function planRelationRestore(
  linkedIds: readonly string[],
  { relation }: RelationDraft,
): RelationChanges | null {
  const changes: RelationChanges = {
    added: relation.added.filter(({ permId }) => !linkedIds.includes(permId)),
    removed: relation.removed.filter((permId) => linkedIds.includes(permId)),
  };
  return isUnchanged(changes) ? null : changes;
}
