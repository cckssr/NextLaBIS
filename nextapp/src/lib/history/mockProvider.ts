// Mock data provider for the history; used without an openBIS server.
// The mocks have no history of their own: it follows from what an entity is
// like today, its past edits, and what the user changed since the server started

import { appendComment, parseCommentLog } from "@/lib/comments/commentLog";
import { getPlaceOf } from "@/lib/entities/movePlace";
import { commonUsers } from "@/lib/mocks/commonUsers";
import {
  createdCollections,
  createdObjects,
  createdProjects,
  entityKey,
  parentLog,
  placeLog,
} from "@/lib/mocks/createdEntities";
import {
  allMockCollections,
  allMockObjects,
  allMockProjects,
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockProjects,
  getMockSpaces,
} from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import { mockPastEdits } from "@/lib/mocks/mockPastEdits";
import type {
  OpenbisDataset,
  OpenbisEntity,
  PersonRef,
} from "@/lib/model/OpenBISModel";
import { isCommentLog } from "@/lib/properties/form/propertyAccess";
import type { RawPropertyValue } from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import type {
  HistoryEntry,
  HistoryKind,
  HistoryRelation,
  LinkedEntity,
  StoredHistory,
} from "./model";
import { linkedKey } from "./model";

type MockEntity = Extract<OpenbisEntity, { kind: HistoryKind }>;

/** What something was like from a time on. */
interface State<T> {
  time: number;
  person: PersonRef | null;
  value: T;
}

type Period = Pick<HistoryEntry, "from" | "to" | "author">;

/** Every state with its end, which is the start of the next one. */
const toPeriods = <T>(states: readonly State<T>[]) =>
  states.map(({ time, person, value }, index) => ({
    from: time,
    to: states[index + 1]?.time ?? null,
    author: person,
    value,
  }));

const LOAD: Record<HistoryKind, () => MockEntity[]> = {
  PROJECT: getMockProjects,
  COLLECTION: getMockCollections,
  OBJECT: getMockObjects,
  DATASET: getMockDatasets,
};

const registeredAt = (entity: OpenbisEntity) =>
  entity.registrationDate.getTime();

/**
 * All states of a part of an entity: what it was like before each past edit,
 * in the mocks, and after each change of the user.
 *
 * @param edits The end of each earlier state, the oldest first
 * @param changes The start of each later one
 */
function toStates<T>(
  entity: MockEntity,
  edits: readonly { time: Date; person: PersonRef; before: T }[],
  mock: T,
  changes: readonly { time: number; value: T }[] = [],
): State<T>[] {
  const starts = [
    { time: registeredAt(entity), person: entity.registrator ?? null },
    ...edits.map(({ time, person }) => ({ time: time.getTime(), person })),
  ];
  return [
    ...[...edits.map(({ before }) => before), mock].map((value, index) => ({
      ...starts[index],
      value,
    })),
    ...changes.map((change) => ({ ...change, person: commonUsers.johnDoe })),
  ];
}

const pastEditsOf = ({ permId }: MockEntity) => mockPastEdits[permId] ?? [];

/** The comment log after each comment. */
function toCommentStates(raw: RawPropertyValue): State<RawPropertyValue>[] {
  let log: string | null = null;
  return (parseCommentLog(raw) ?? []).map(({ date, userId, text }) => {
    const comment = {
      date: date ?? new Date(0),
      userId: userId ?? "",
      text,
    };
    log = appendComment(log, comment);
    const person = Object.values(commonUsers).find((u) => u.userId === userId);
    return { time: comment.date.getTime(), person: person ?? null, value: log };
  });
}

function getValues(entity: MockEntity): HistoryEntry[] {
  if (entity.kind === "PROJECT") return [];
  const { assignments, properties } = getMockProperties(entity);
  return assignments.flatMap((assignment) => {
    const { code, multiValue } = assignment.propertyType;
    const current = properties[code] ?? null;
    const edits = pastEditsOf(entity).flatMap(({ before, ...edit }) =>
      before && code in before
        ? [{ ...edit, before: before[code] ?? null }]
        : [],
    );
    const states = isCommentLog(assignment)
      ? toCommentStates(current)
      : toStates<RawPropertyValue>(entity, edits, current);
    return toPeriods(states).flatMap(({ value, ...period }): HistoryEntry[] =>
      value === null || isEmptyRawValue(value)
        ? []
        : // Each value of a multi-value property has an entry.
          (multiValue && Array.isArray(value)
            ? (value as string[] | string[][])
            : [value as string | string[]]
          ).map((one) => ({ ...period, type: "value", code, value: one })),
    );
  });
}

/** Where an entity was, and how long. */
function getPlaces(entity: MockEntity) {
  // What the user changed is not in these, but in the log.
  const mock =
    [
      ...allMockProjects,
      ...createdProjects,
      ...allMockCollections,
      ...createdCollections,
      ...allMockObjects,
      ...createdObjects,
    ].find((e) => entityKey(e) === entityKey(entity)) ?? entity;
  const edits = pastEditsOf(entity).flatMap(({ placeBefore, ...edit }) =>
    placeBefore ? [{ ...edit, before: placeBefore as LinkedEntity }] : [],
  );
  const moves = placeLog
    .filter(({ key }) => key === entityKey(entity))
    .map(({ time, place }) => ({ time, value: place as LinkedEntity }));
  return toPeriods(
    toStates<LinkedEntity | null>(entity, edits, getPlaceOf(mock), moves),
  );
}

/** The parents of an object, and how long it had them. */
function getParents(object: Extract<MockEntity, { kind: "OBJECT" }>) {
  const mock =
    [...allMockObjects, ...createdObjects].find(
      ({ permId }) => permId === object.permId,
    ) ?? object;
  const edits = pastEditsOf(object).flatMap(({ parentsBefore, ...edit }) =>
    parentsBefore ? [{ ...edit, before: parentsBefore }] : [],
  );
  const changes = parentLog
    .filter(({ permId }) => permId === object.permId)
    .map(({ time, parentIds }) => ({ time, value: parentIds }));
  const parentIds = (mock.parents ?? []).map(({ permId }) => permId as string);
  return toPeriods(toStates(object, edits, parentIds, changes));
}

/** Links between two entities that nobody changed since both exist. */
function toFixedLinks(
  relation: HistoryRelation,
  entity: MockEntity,
  others: readonly { permId: string }[] | null | undefined,
): HistoryEntry[] {
  return (others ?? []).flatMap(({ permId }): HistoryEntry[] => {
    const other = LOAD[entity.kind]().find((e) => e.permId === permId);
    if (!other) return [];
    const newer = registeredAt(other) > registeredAt(entity) ? other : entity;
    return [
      {
        type: "link",
        relation,
        entity: { kind: entity.kind, permId },
        from: registeredAt(newer),
        to: null,
        author: newer.registrator ?? null,
      },
    ];
  });
}

const toLink = (
  relation: HistoryRelation,
  { kind, permId }: LinkedEntity,
  { from, to, author }: Period,
): HistoryEntry => ({
  type: "link",
  relation,
  entity: { kind, permId },
  from,
  to,
  author,
});

const isSame = (a: LinkedEntity | null, b: LinkedEntity) =>
  a !== null && linkedKey(a) === linkedKey(b);

/** What was in an entity: objects, collections, and datasets. */
function getContent(entity: MockEntity): HistoryEntry[] {
  const inside = [
    ...(entity.kind === "PROJECT" ? getMockCollections() : []),
    ...(entity.kind === "PROJECT" || entity.kind === "COLLECTION"
      ? getMockObjects()
      : []),
    ...(entity.kind === "DATASET" ? [] : getMockDatasets()),
  ];
  return inside.flatMap((other) =>
    getPlaces(other)
      .filter(({ value }) => isSame(value, entity))
      .map((period) =>
        toLink(other.kind === "DATASET" ? "dataset" : "content", other, period),
      ),
  );
}

function getObjectLinks(
  object: Extract<MockEntity, { kind: "OBJECT" }>,
): HistoryEntry[] {
  const links = getMockObjects().flatMap((child) =>
    getParents(child).flatMap(({ value: parentIds, ...period }) => {
      if (child.permId === object.permId)
        return parentIds.map((permId) =>
          toLink("parent", { kind: "OBJECT", permId }, period),
        );
      return parentIds.includes(object.permId)
        ? [toLink("child", child, period)]
        : [];
    }),
  );
  return [
    // What stays the same through a change has one entry, not two.
    ...joinPeriods(links),
    ...toFixedLinks(
      "container",
      object,
      object.container ? [object.container] : [],
    ),
    ...toFixedLinks("component", object, object.components),
  ];
}

/** Joins links that go on where the same one ended. */
function joinPeriods(links: readonly HistoryEntry[]): HistoryEntry[] {
  const joined: HistoryEntry[] = [];
  for (const link of links) {
    const before = joined.find(
      (other) =>
        other.type === "link" &&
        link.type === "link" &&
        other.relation === link.relation &&
        isSame(other.entity, link.entity) &&
        other.to === link.from,
    );
    if (before) before.to = link.to;
    else joined.push({ ...link });
  }
  return joined;
}

const getDatasetLinks = (dataset: OpenbisDataset): HistoryEntry[] => [
  ...toFixedLinks("parent", dataset, dataset.parents),
  ...toFixedLinks("child", dataset, dataset.children),
  ...toFixedLinks("container", dataset, dataset.containers),
  ...toFixedLinks("component", dataset, dataset.components),
];

/** Leaves out links to what is deleted, and links from before both existed. */
function keepPossible(entries: readonly HistoryEntry[]): HistoryEntry[] {
  const registered = new Map(
    [
      ...getMockSpaces(),
      ...getMockProjects(),
      ...getMockCollections(),
      ...getMockObjects(),
      ...getMockDatasets(),
    ].map((entity) => [entityKey(entity), registeredAt(entity)]),
  );
  return entries.flatMap((entry): HistoryEntry[] => {
    if (entry.type === "value") return [entry];
    const since = registered.get(linkedKey(entry.entity));
    if (since === undefined) return [];
    // The dates of the mocks do not always fit together.
    const from = Math.max(entry.from, since);
    return entry.to === null || from < entry.to ? [{ ...entry, from }] : [];
  });
}

/** See `getEntityHistory`. */
export function getHistoryMock(
  kind: HistoryKind,
  permId: string,
): StoredHistory | null {
  const entity = LOAD[kind]().find((e) => e.permId === permId);
  if (!entity) return null;
  const places = getPlaces(entity).flatMap(({ value, ...period }) =>
    value ? [toLink("place", value, period)] : [],
  );
  return {
    kind,
    permId,
    code: entity.code,
    name: entity.kind === "PROJECT" ? null : withMockName(entity).name,
    registrationDate: entity.registrationDate,
    registrator: entity.registrator ?? null,
    frozen: entity.frozen,
    assignments:
      entity.kind === "PROJECT" ? [] : getMockProperties(entity).assignments,
    entries: [
      ...getValues(entity),
      ...keepPossible([
        ...places,
        ...getContent(entity),
        ...(entity.kind === "OBJECT" ? getObjectLinks(entity) : []),
        ...(entity.kind === "DATASET" ? getDatasetLinks(entity) : []),
      ]),
    ],
  };
}
