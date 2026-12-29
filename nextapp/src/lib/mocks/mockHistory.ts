/** Histories as the page shows them, for stories. */
import { buildHistory, getLinkedEntities } from "@/lib/history/buildHistory";
import { buildState, getStateLinkedEntities } from "@/lib/history/buildState";
import { DEFAULT_HISTORY_VIEW } from "@/lib/history/historyView";
import { getHistoryMock } from "@/lib/history/mockProvider";
import {
  linkedKey,
  type EntityHistory,
  type EntityStateOverview,
  type HistoryKind,
  type HistoryView,
  type LinkedEntity,
  type StoredHistory,
} from "@/lib/history/model";
import { getNavigationEntitiesMock } from "@/lib/navigation/mockProvider";
import { commonUsers } from "./commonUsers";
import { allMockReferenceObjects } from "./objectTypes/mockObjectTypes";
import { quantumDotAssignments } from "./mockPropertyTypes";

function getNames(entities: readonly LinkedEntity[]): EntityHistory["names"] {
  const nodes = getNavigationEntitiesMock(
    entities.map(({ kind, permId }) => ({ kind, id: permId })),
  );
  return Object.fromEntries(
    nodes.map((node) => [linkedKey(node), node.name ?? node.code]),
  );
}

/** What `getEntityHistory` returns for a stored history. */
export function toEntityHistory(
  stored: StoredHistory,
  view: Partial<HistoryView> = {},
): EntityHistory {
  const history = buildHistory(stored, { ...DEFAULT_HISTORY_VIEW, ...view });
  return { ...history, names: getNames(getLinkedEntities(history)) };
}

/** What `getEntityState` returns for a stored history. */
export function toEntityState(
  stored: StoredHistory,
  time: number,
): EntityStateOverview {
  const state = buildState(stored, time);
  if (!state) throw new Error("There was nothing at that time");
  return {
    ...state,
    names: getNames(getStateLinkedEntities(state)),
    objects: allMockReferenceObjects,
    canEdit: true,
  };
}

/** An earlier state of one of the mock entities. */
export function getMockState(
  kind: HistoryKind,
  permId: string,
  time: string,
): EntityStateOverview {
  const stored = getHistoryMock(kind, permId);
  if (!stored) throw new Error(`No mock ${kind} ${permId}`);
  return toEntityState(stored, Date.parse(time));
}

/** The history of one of the mock entities. */
export function getMockHistory(
  kind: HistoryKind,
  permId: string,
  view?: Partial<HistoryView>,
): EntityHistory {
  const stored = getHistoryMock(kind, permId);
  if (!stored) throw new Error(`No mock ${kind} ${permId}`);
  return toEntityHistory(stored, view);
}

/** Some of the mock entities with past edits. */
export const HISTORY_IDS = {
  PROJECT: "20240110090000001-6001",
  COLLECTION: "20240115093000123-4501",
  OBJECT: "20240115093015001-5001",
  DATASET: "20240117143000002-6002",
} satisfies Record<HistoryKind, string>;

const REGISTERED = Date.UTC(2026, 1, 2, 8);
const HOUR = 3_600_000;
const QD = "QUANTUM_DOT_SAMPLE";

/** An object with the given entries; times are in hours. */
export function mockStoredHistory(
  entries: StoredHistory["entries"],
): StoredHistory {
  return {
    kind: "OBJECT",
    permId: "20260202080000000-1",
    code: "QD_TEST",
    name: null,
    registrationDate: new Date(REGISTERED),
    registrator: commonUsers.johnDoe,
    frozen: false,
    assignments: quantumDotAssignments,
    entries: entries.map((entry) => ({
      ...entry,
      from: REGISTERED + entry.from * HOUR,
      to: entry.to === null ? null : REGISTERED + entry.to * HOUR,
    })),
  };
}

const author = commonUsers.aliceWilson;
const PROTOCOL =
  "The crude product was precipitated with ethanol, centrifuged, and redispersed in hexane. ".repeat(
    12,
  );

/** What rarely happens, but has to be readable. */
export const unusualHistory = mockStoredHistory([
  // A long text with one change in the middle.
  {
    type: "value",
    code: `${QD}.PREPARATION_NOTES`,
    value: `${PROTOCOL}Heated to 280 °C. ${PROTOCOL}`,
    from: 0,
    to: 24,
    author,
  },
  {
    type: "value",
    code: `${QD}.PREPARATION_NOTES`,
    value: `${PROTOCOL}Heated to 300 °C. ${PROTOCOL}`,
    from: 24,
    to: null,
    author,
  },
  // The content of a table cannot be compared.
  {
    type: "value",
    code: `${QD}.SPECTRUM_TABLE`,
    value: "<DATA>a</DATA>",
    from: 0,
    to: 24,
    author,
  },
  {
    type: "value",
    code: `${QD}.SPECTRUM_TABLE`,
    value: "<DATA>b</DATA>",
    from: 24,
    to: null,
    author,
  },
  // A property the type does not have any more.
  {
    type: "value",
    code: "FORMER_PROPERTY",
    value: "a",
    from: 24,
    to: null,
    author,
  },
  // The user cannot see it, so it has no name.
  {
    type: "link",
    relation: "child",
    entity: { kind: "OBJECT", permId: "20260203080000000-9999" },
    from: 24,
    to: null,
    author,
  },
  // Changed and changed back.
  {
    type: "value",
    code: `${QD}.QUALITY_SCORE`,
    value: "80",
    from: 0,
    to: 48,
    author,
  },
  {
    type: "value",
    code: `${QD}.QUALITY_SCORE`,
    value: "90",
    from: 48,
    to: 48.1,
    author,
  },
  {
    type: "value",
    code: `${QD}.QUALITY_SCORE`,
    value: "80",
    from: 48.1,
    to: null,
    author,
  },
]);

/** A script registered 142 datasets one after the other, over midnight. */
export const scriptHistory = mockStoredHistory(
  Array.from({ length: 142 }, (_, index) => ({
    type: "link",
    relation: "dataset",
    entity: { kind: "DATASET", permId: `20260203220000000-${index}` },
    from: 14 + index / 60,
    to: null,
    author: commonUsers.system,
  })),
);

/** Something saved every day for four months. */
export const longHistory = mockStoredHistory(
  Array.from({ length: 120 }, (_, index) => ({
    type: "value",
    code: `${QD}.QUALITY_SCORE`,
    value: String(index),
    from: index * 24,
    to: index === 119 ? null : (index + 1) * 24,
    author,
  })),
);
