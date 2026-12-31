import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyScalar,
  RawPropertyValue,
} from "@/lib/properties/model";
import {
  linkedKey,
  type HistoryEntry,
  type HistoryRelation,
  type LinkedEntity,
  type StoredChange,
  type StoredHistory,
  type StoredSave,
} from "./model";

export type ValueEntry = Extract<HistoryEntry, { type: "value" }>;
export type LinkEntry = Extract<HistoryEntry, { type: "link" }>;

/**
 * The value of a property from its entries: openBIS has one for each value of
 * a multi-value property, else a single one.
 *
 * @param propertyType `undefined` if the entity type no longer has the property
 */
export function valueOf(
  entries: readonly ValueEntry[],
  propertyType: PropertyTypeDefinition | undefined,
): RawPropertyValue {
  if (entries.length === 0) return null;
  if (entries.length === 1 && !propertyType?.multiValue)
    return entries[0].value;
  // A list of lists for several arrays, else a list of single values.
  return entries.map(({ value }) => value) as RawPropertyScalar[];
}

/**
 * Whether two values from the history are the same. The entries of a
 * multi-value property come in any order, so their order says nothing; the
 * order within an array does.
 */
export function isSameValue(
  a: RawPropertyValue,
  b: RawPropertyValue,
  propertyType: PropertyTypeDefinition | undefined,
): boolean {
  const isArray =
    propertyType?.dataType.startsWith("ARRAY_") && !propertyType.multiValue;
  const toKey = (value: RawPropertyValue) =>
    JSON.stringify(
      Array.isArray(value) && !isArray
        ? value.map((entry) => JSON.stringify(entry)).sort()
        : value,
    );
  return toKey(a) === toKey(b);
}

/**
 * What an entity is linked to can go to the trash and come back. openBIS then
 * has two entries that start at the same time, one of them with an end. The
 * link was there all along.
 */
function mergeRestored(entries: readonly HistoryEntry[]): HistoryEntry[] {
  const links = entries.filter((e): e is LinkEntry => e.type === "link");
  const byStart = Map.groupBy(
    links,
    (e) => `${e.relation} ${linkedKey(e.entity)} ${e.from}`,
  );
  const merged = [...byStart.values()].map((same) =>
    same.reduce((a, b) =>
      a.to === null || (b.to !== null && a.to >= b.to) ? a : b,
    ),
  );
  return [...entries.filter((e) => e.type === "value"), ...merged];
}

function readLinks(
  started: readonly LinkEntry[],
  ended: readonly LinkEntry[],
): StoredChange[] {
  const relations = new Set([...started, ...ended].map((e) => e.relation));
  return [...relations].flatMap((relation): StoredChange[] => {
    const entitiesOf = (entries: readonly LinkEntry[]): LinkedEntity[] =>
      entries.filter((e) => e.relation === relation).map((e) => e.entity);
    const now = entitiesOf(started);
    const old = entitiesOf(ended);
    if (relation === "place")
      return [{ type: "move", from: old[0] ?? null, to: now[0] ?? null }];
    const without = (all: LinkedEntity[], others: LinkedEntity[]) =>
      all.filter((e) => !others.some((o) => linkedKey(o) === linkedKey(e)));
    const added = without(now, old);
    const removed = without(old, now);
    return added.length + removed.length > 0
      ? [{ type: "links", relation, added, removed }]
      : [];
  });
}

/** Order of the changes within a save; properties follow their form. */
export const RELATION_ORDER: HistoryRelation[] = [
  "place",
  "parent",
  "child",
  "container",
  "component",
  "content",
  "dataset",
];

function sortChanges(
  changes: StoredChange[],
  assignments: readonly PropertyAssignment[],
): StoredChange[] {
  const codes = new Map(
    assignments.map(({ propertyType, ordinal }) => [
      propertyType.code,
      ordinal,
    ]),
  );
  const rank = (change: StoredChange): [group: number, order: number] => {
    if (change.type === "property")
      return [0, codes.get(change.code) ?? Number.MAX_SAFE_INTEGER];
    const relation = change.type === "move" ? "place" : change.relation;
    return [1, RELATION_ORDER.indexOf(relation)];
  };
  return changes.toSorted((a, b) => {
    const [groupA, orderA] = rank(a);
    const [groupB, orderB] = rank(b);
    return groupA - groupB || orderA - orderB;
  });
}

/** The entries without the traces of the trash; none starts before the entity. */
export function readEntries({
  entries,
  registrationDate,
}: Pick<StoredHistory, "entries" | "registrationDate">): HistoryEntry[] {
  const registered = registrationDate.getTime();
  // What is as old as the entity belongs to its registration.
  return mergeRestored(entries).map((entry) => ({
    ...entry,
    from: Math.max(entry.from, registered),
  }));
}

/**
 * Reads the history of an entity as a list of saves, newest first.
 *
 * openBIS stores for each value and link how long it was there. Everything
 * that starts or ends at the same moment was saved at once. Who did it is
 * known only from what starts: an entry that only ends has no name.
 */
export function readSaves(history: StoredHistory): StoredSave[] {
  const { assignments, registrator } = history;
  const registered = history.registrationDate.getTime();
  const entries = readEntries(history);
  const starts = Map.groupBy(entries, ({ from }) => from);
  const ends = Map.groupBy(
    entries.filter(({ to }) => to !== null),
    ({ to }) => Number(to),
  );
  const valuesByCode = Map.groupBy(
    entries.filter((e): e is ValueEntry & HistoryEntry => e.type === "value"),
    ({ code }) => code,
  );
  const types = new Map(
    assignments.map(({ propertyType }) => [propertyType.code, propertyType]),
  );
  const times = [...new Set([registered, ...starts.keys(), ...ends.keys()])];
  return times
    .sort((a, b) => b - a)
    .flatMap((time): StoredSave[] => {
      const started = starts.get(time) ?? [];
      const ended = ends.get(time) ?? [];
      const touched = [...started, ...ended];
      const codes = new Set(
        touched.flatMap((e) => (e.type === "value" ? e.code : [])),
      );
      const properties = [...codes].flatMap((code) => {
        const values = valuesByCode.get(code) ?? [];
        const type = types.get(code);
        const before = valueOf(
          values.filter((v) => v.from < time && (v.to ?? Infinity) >= time),
          type,
        );
        const after = valueOf(
          values.filter((v) => v.from <= time && (v.to ?? Infinity) > time),
          type,
        );
        if (isSameValue(before, after, type)) return [];
        return [{ type: "property" as const, code, before, after }];
      });
      const isLink = (e: HistoryEntry): e is LinkEntry => e.type === "link";
      const changes = sortChanges(
        [
          ...properties,
          ...readLinks(started.filter(isLink), ended.filter(isLink)),
        ],
        assignments,
      );
      const isRegistration = time === registered;
      if (!isRegistration && changes.length === 0) return [];
      const author = started.find((e) => e.author !== null)?.author ?? null;
      return [
        {
          time,
          person: isRegistration ? (registrator ?? author) : author,
          isRegistration,
          changes,
        },
      ];
    });
}
