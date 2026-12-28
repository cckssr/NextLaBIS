/** Rules of openBIS for tags. A tag belongs to one user, and only they see it. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

/** Kinds of entities that can have tags. */
export type TaggableKind = Extract<
  OpenbisEntityKind,
  "COLLECTION" | "OBJECT" | "DATASET"
>;

const TAGGABLE_KINDS: readonly OpenbisEntityKind[] = [
  "COLLECTION",
  "OBJECT",
  "DATASET",
] satisfies TaggableKind[];

export const isTaggableKind = (kind: OpenbisEntityKind): kind is TaggableKind =>
  TAGGABLE_KINDS.includes(kind);

export const MAX_TAG_LENGTH = 100;

/** Tags that differ only in upper and lower case are the same for openBIS. */
const toKey = (tag: string) => tag.toUpperCase();

/** The tags without those that are the same; the first spelling stays. */
export function uniqueTags(tags: readonly string[]): string[] {
  const byKey = new Map<string, string>();
  for (const tag of tags) {
    if (!byKey.has(toKey(tag))) byKey.set(toKey(tag), tag);
  }
  return [...byKey.values()];
}

/** Why openBIS would refuse a tag, or `null`. */
export function validateTag(tag: string): string | null {
  if (!tag) return "A tag cannot be empty.";
  if (/[\s,/\\]/.test(tag))
    return "A tag cannot contain spaces, commas, or slashes.";
  if (tag.length > MAX_TAG_LENGTH)
    return `A tag can have at most ${MAX_TAG_LENGTH} characters.`;
  return null;
}

/** Tags a user puts on an entity, and takes off it. */
export interface TagPatch {
  add: string[];
  remove: string[];
}

/** What changed; another spelling of the same tag is no change. */
export function toTagPatch(
  before: readonly string[],
  after: readonly string[],
): TagPatch {
  const keysBefore = new Set(before.map(toKey));
  const keysAfter = new Set(after.map(toKey));
  return {
    add: uniqueTags(after).filter((tag) => !keysBefore.has(toKey(tag))),
    remove: before.filter((tag) => !keysAfter.has(toKey(tag))),
  };
}

/** The tags after a change. */
export function applyTagPatch(
  tags: readonly string[],
  { add, remove }: TagPatch,
): string[] {
  const removed = new Set(remove.map(toKey));
  return uniqueTags([
    ...tags.filter((tag) => !removed.has(toKey(tag))),
    ...add,
  ]);
}
