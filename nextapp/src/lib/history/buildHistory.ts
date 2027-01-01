import type { PersonRef } from "@/lib/model/OpenBISModel";
import { isCommentLog } from "@/lib/properties/form/propertyAccess";
import type { PropertyAssignment } from "@/lib/properties/model";
import { groupSaves, toItem, type StoredItem } from "./groupSaves";
import { HISTORY_CATEGORIES } from "./historyView";
import type {
  EntityHistory,
  HistoryCategory,
  HistoryItem,
  HistorySave,
  HistoryView,
  LinkedEntity,
  StoredChange,
  StoredHistory,
  StoredSave,
} from "./model";
import { readSaves } from "./readSaves";
import { toHistoryChange } from "./toHistoryChange";

/** Single saves the browser gets of one item. */
const MAX_SAVES = 50;

export function toCategory(
  change: StoredChange,
  assignments: ReadonlyMap<string, PropertyAssignment>,
): HistoryCategory {
  if (change.type === "move") return "moves";
  if (change.type === "property") {
    const assignment = assignments.get(change.code);
    return assignment && isCommentLog(assignment) ? "comments" : "properties";
  }
  if (change.relation === "content") return "contents";
  if (change.relation === "dataset") return "datasets";
  return "relations";
}

/** What is left of the saves with the filters of the user. */
function filterSaves(
  saves: readonly StoredSave[],
  { hidden, field, personId }: HistoryView,
  categoryOf: (change: StoredChange) => HistoryCategory,
): StoredSave[] {
  return saves.flatMap((save) => {
    if (personId !== null && save.person?.userId !== personId) return [];
    const changes = save.changes.filter((change) =>
      field === null
        ? !hidden.includes(categoryOf(change))
        : change.type === "property" && change.code === field,
    );
    // The history always ends with the registration, whatever is hidden.
    const stays = changes.length > 0 || (save.isRegistration && !field);
    return stays ? [{ ...save, changes }] : [];
  });
}

function getFields(
  { assignments }: StoredHistory,
  saves: readonly StoredSave[],
): EntityHistory["fields"] {
  const codes = new Set(
    saves.flatMap(({ changes }) =>
      changes.flatMap((c) => (c.type === "property" ? c.code : [])),
    ),
  );
  const known = assignments
    .filter((a) => !isCommentLog(a) && codes.has(a.propertyType.code))
    .toSorted((a, b) => a.ordinal - b.ordinal)
    .map(({ propertyType: { code, label } }) => ({ code, label }));
  const assigned = new Set(assignments.map((a) => a.propertyType.code));
  const former = [...codes]
    .filter((code) => !assigned.has(code))
    .sort()
    .map((code) => ({ code, label: code }));
  return [...known, ...former];
}

function getPeople(saves: readonly StoredSave[]): PersonRef[] {
  const people = new Map<string, PersonRef>();
  for (const { person } of saves) if (person) people.set(person.userId, person);
  return [...people.values()];
}

/** Everything a history shows, except for the names of linked entities. */
export function buildHistory(
  history: StoredHistory,
  view: HistoryView,
): Omit<EntityHistory, "names"> {
  const { kind, permId, code, name, assignments } = history;
  const byCode = new Map(assignments.map((a) => [a.propertyType.code, a]));
  const categoryOf = (change: StoredChange) => toCategory(change, byCode);

  const saves = readSaves(history);
  const filtered = filterSaves(saves, view, categoryOf);
  // Of a single property, every value counts.
  const items =
    view.field === null
      ? groupSaves(filtered, categoryOf)
      : filtered.map((save) => toItem([save]));

  const toSave = (save: StoredSave): HistorySave => ({
    time: save.time,
    person: save.person,
    isRegistration: save.isRegistration,
    changes: save.changes.map((change) => toHistoryChange(change, byCode)),
  });
  const toShown = (item: StoredItem): HistoryItem => ({
    ...toSave(item),
    since: item.since,
    saveCount: item.saves.length,
    saves:
      item.saves.length > 1 ? item.saves.slice(0, MAX_SAVES).map(toSave) : [],
  });

  const counts: EntityHistory["counts"] = {};
  for (const category of HISTORY_CATEGORIES) {
    const count = saves.filter(
      ({ isRegistration, changes }) =>
        !isRegistration && changes.some((c) => categoryOf(c) === category),
    ).length;
    if (count > 0) counts[category] = count;
  }

  return {
    kind,
    permId,
    code,
    name,
    assignments,
    items: items.slice(0, view.limit).map(toShown),
    olderCount: Math.max(0, items.length - view.limit),
    counts,
    fields: getFields(history, saves),
    people: getPeople(saves),
  };
}

/** Every entity the items link to, also the values of object properties. */
export function getLinkedEntities({
  items,
  assignments,
}: Pick<EntityHistory, "items" | "assignments">): LinkedEntity[] {
  const objectCodes = new Set(
    assignments
      .filter(({ propertyType }) => propertyType.dataType === "OBJECT")
      .map(({ propertyType }) => propertyType.code),
  );
  return items
    .flatMap((item) => [item, ...item.saves])
    .flatMap(({ changes }) => changes)
    .flatMap((change): (LinkedEntity | null)[] => {
      switch (change.type) {
        case "move":
          return [change.from, change.to];
        case "links":
          return [...change.added.entities, ...change.removed.entities];
        case "property":
          return objectCodes.has(change.code)
            ? [change.before, change.after]
                .flat(2)
                .filter((value) => value !== null)
                .map((value) => ({ kind: "OBJECT", permId: String(value) }))
            : [];
        default:
          return [];
      }
    })
    .filter((entity) => entity !== null);
}
