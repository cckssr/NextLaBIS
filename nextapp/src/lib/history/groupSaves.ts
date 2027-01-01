import {
  linkedKey,
  type HistoryCategory,
  type LinkedEntity,
  type StoredChange,
  type StoredSave,
} from "./model";

/** Several saves in a row that a user made as one piece of work. */
export interface StoredItem extends StoredSave {
  since: number;
  /** Newest first. */
  saves: readonly StoredSave[];
}

/** Two saves with more time between them are two pieces of work. */
const MAX_PAUSE_MS = 10 * 60_000;

/** A move or a comment is an event of its own. */
const GROUPED: readonly HistoryCategory[] = [
  "properties",
  "relations",
  "contents",
  "datasets",
];

const without = (
  entities: readonly LinkedEntity[],
  others: readonly LinkedEntity[],
) => {
  const keys = new Set(others.map(linkedKey));
  return entities.filter((entity) => !keys.has(linkedKey(entity)));
};

/** What is different after both changes, or `null` if they cancel out. */
function combine(
  older: StoredChange,
  newer: StoredChange,
): StoredChange | null {
  if (older.type === "property" && newer.type === "property") {
    const { before } = older;
    const { after } = newer;
    return JSON.stringify(before) === JSON.stringify(after)
      ? null
      : { ...newer, before };
  }
  if (older.type === "links" && newer.type === "links") {
    const added = [
      ...without(older.added, newer.removed),
      ...without(newer.added, older.removed),
    ];
    const removed = [
      ...without(older.removed, newer.added),
      ...without(newer.removed, older.added),
    ];
    return added.length + removed.length > 0
      ? { ...newer, added, removed }
      : null;
  }
  return newer;
}

const keyOf = (change: StoredChange) =>
  change.type === "property"
    ? `property ${change.code}`
    : change.type === "links"
      ? `links ${change.relation}`
      : "move";

/** The difference between before the first and after the last save. */
function sumUp(saves: readonly StoredSave[]): StoredChange[] {
  const sum = new Map<string, StoredChange | null>();
  for (const { changes } of saves.toReversed())
    for (const change of changes) {
      const key = keyOf(change);
      const older = sum.get(key);
      sum.set(key, older ? combine(older, change) : change);
    }
  return [...sum.values()].filter((change) => change !== null);
}

/** Several saves as one item, newest first. */
export const toItem = (saves: readonly StoredSave[]): StoredItem => ({
  ...saves[0],
  since: saves[saves.length - 1].time,
  changes: saves.length > 1 ? sumUp(saves) : saves[0].changes,
  saves,
});

/**
 * Puts saves in a row together that one person made shortly after each other,
 * all of the same category: someone who corrects five fields, or a script that
 * registers a hundred objects, is one item.
 *
 * @param saves Newest first
 */
export function groupSaves(
  saves: readonly StoredSave[],
  categoryOf: (change: StoredChange) => HistoryCategory,
): StoredItem[] {
  /** The category of a save that can be grouped, or `null`. */
  const groupOf = ({ changes, isRegistration }: StoredSave) => {
    const categories = new Set(changes.map(categoryOf));
    const [category] = categories;
    return !isRegistration &&
      categories.size === 1 &&
      GROUPED.includes(category)
      ? category
      : null;
  };

  const groups: StoredSave[][] = [];
  for (const save of saves) {
    const newer = groups.at(-1)?.at(-1);
    const isSameWork =
      newer &&
      save.person !== null &&
      save.person.userId === newer.person?.userId &&
      newer.time - save.time <= MAX_PAUSE_MS &&
      groupOf(save) !== null &&
      groupOf(save) === groupOf(newer);
    if (isSameWork) groups[groups.length - 1].push(save);
    else groups.push([save]);
  }
  return groups.map(toItem);
}
