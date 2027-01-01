import {
  getPropertyLock,
  isCommentLog,
} from "@/lib/properties/form/propertyAccess";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { toCategory } from "./buildHistory";
import { groupSaves } from "./groupSaves";
import type {
  EntityState,
  HistoryEntry,
  LinkedEntity,
  StateDifference,
  StoredHistory,
} from "./model";
import { linkedKey } from "./model";
import {
  isSameValue,
  readEntries,
  readSaves,
  RELATION_ORDER,
  valueOf,
  type LinkEntry,
  type ValueEntry,
} from "./readSaves";
import { toHistoryChange, toShownLinks } from "./toHistoryChange";

/** What was there at a time: from its start until just before its end. */
const isThere =
  (time: number) =>
  ({ from, to }: HistoryEntry) =>
    from <= time && (to ?? Infinity) > time;

function toValues(
  entries: readonly HistoryEntry[],
  assignments: readonly PropertyAssignment[],
): RawPropertyValues {
  const types = new Map(
    assignments.map(({ propertyType }) => [propertyType.code, propertyType]),
  );
  const byCode = Map.groupBy(
    entries.filter((e): e is ValueEntry & HistoryEntry => e.type === "value"),
    ({ code }) => code,
  );
  return Object.fromEntries(
    [...byCode].map(([code, values]) => [
      code,
      valueOf(values, types.get(code)),
    ]),
  );
}

/** The values of an entity at a time, in milliseconds, by code. */
export const getValuesAt = (
  history: StoredHistory,
  time: number,
): RawPropertyValues =>
  toValues(readEntries(history).filter(isThere(time)), history.assignments);

function toStateLinks(
  then: readonly HistoryEntry[],
  now: readonly HistoryEntry[],
): EntityState["links"] {
  const linksOf = (entries: readonly HistoryEntry[]) =>
    entries.filter((e): e is LinkEntry & HistoryEntry => e.type === "link");
  const without = (all: LinkedEntity[], others: LinkedEntity[]) => {
    const keys = new Set(others.map(linkedKey));
    return all.filter((entity) => !keys.has(linkedKey(entity)));
  };
  return RELATION_ORDER.flatMap((relation) => {
    const [old, today] = [linksOf(then), linksOf(now)].map((links) =>
      links.filter((e) => e.relation === relation).map((e) => e.entity),
    );
    if (old.length + today.length === 0) return [];
    return [
      {
        relation,
        then: toShownLinks(old),
        addedSince: toShownLinks(without(today, old)),
        removedSince: toShownLinks(without(old, today)),
      },
    ];
  });
}

/**
 * What openBIS had stored of an entity at a time, and what is different today.
 *
 * @param time In milliseconds; what was saved in that moment belongs to it
 * @returns `null` if the entity did not exist yet
 */
export function buildState(
  history: StoredHistory,
  time: number,
): EntityState | null {
  const { kind, permId, code, name, registrationDate } = history;
  if (time < registrationDate.getTime()) return null;

  const entries = readEntries(history);
  const then = entries.filter(isThere(time));
  const now = entries.filter(({ to }) => to === null);
  const [properties, today] = [then, now].map((entries) =>
    toValues(entries, history.assignments),
  );

  // openBIS computes these again and again, and keeps no old values.
  const isComputed = (a: (typeof history.assignments)[number]) =>
    getPropertyLock(a) === "computed";
  const assignments = history.assignments.filter(
    (a) => !isCommentLog(a) && !isComputed(a),
  );
  const byCode = new Map(assignments.map((a) => [a.propertyType.code, a]));
  const differences = Object.fromEntries(
    [...byCode.keys()].flatMap((property) => {
      const [before, after] = [
        properties[property] ?? null,
        today[property] ?? null,
      ];
      if (isSameValue(before, after, byCode.get(property)?.propertyType))
        return [];
      const change = toHistoryChange(
        { type: "property", code: property, before, after },
        byCode,
      );
      return [[property, change as StateDifference]];
    }),
  );

  const allByCode = new Map(
    history.assignments.map((a) => [a.propertyType.code, a]),
  );
  const items = groupSaves(readSaves(history), (change) =>
    toCategory(change, allByCode),
  );
  const isBefore = (item: { time: number }) => item.time <= time;
  // The last item led to this state, so the one before it is the older state,
  // unless the time is in the middle of an item.
  const isWithin = items.some(({ since, time: end }) => {
    return since <= time && time < end;
  });
  const older = items.filter(isBefore)[isWithin ? 0 : 1];
  const newer = items.findLast((item) => !isBefore(item));
  return {
    kind,
    permId,
    code,
    name,
    time,
    olderTime: older?.time ?? null,
    newerTime: newer?.time ?? null,
    assignments,
    computed: history.assignments
      .filter(isComputed)
      .map(({ propertyType }) => propertyType.label),
    // Those the type no longer has are not among the assignments.
    properties: Object.fromEntries(
      Object.entries(properties).filter(([property]) => {
        const assignment = allByCode.get(property);
        return !assignment || byCode.has(property);
      }),
    ),
    differences,
    links: toStateLinks(then, now),
  };
}

/** permIds of the objects that values refer to, then and today. */
export function getReferencedIds({
  assignments,
  properties,
  differences,
}: Pick<EntityState, "assignments" | "properties" | "differences">): string[] {
  const ids = assignments
    .filter(({ propertyType }) => propertyType.dataType === "OBJECT")
    .flatMap(({ propertyType: { code } }) => {
      const difference = differences[code];
      return [
        properties[code],
        difference?.type === "property" ? difference.after : null,
      ].flat(2);
    })
    .filter((value) => value != null);
  return [...new Set(ids.map(String))];
}

/** Every entity the links of a state lead to. */
export const getStateLinkedEntities = ({
  links,
}: Pick<EntityState, "links">): LinkedEntity[] =>
  links.flatMap(({ then, addedSince, removedSince }) =>
    [then, addedSince, removedSince].flatMap(({ entities }) => entities),
  );
