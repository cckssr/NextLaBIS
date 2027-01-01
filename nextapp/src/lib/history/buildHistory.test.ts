import { describe, expect, it } from "vitest";

import type { PropertyAssignment, PropertyDataType } from "../properties/model";
import { buildHistory, getLinkedEntities } from "./buildHistory";
import { DEFAULT_HISTORY_VIEW } from "./historyView";
import type { HistoryEntry, HistoryView, StoredHistory } from "./model";

const MINUTE = 60_000;
const START = Date.UTC(2026, 0, 1, 9);
const at = (minutes: number) => START + minutes * MINUTE;

const ANNA = { userId: "anna" };
const EVA = { userId: "eva" };

const assign = (
  code: string,
  dataType: PropertyDataType,
  rest: Partial<PropertyAssignment["propertyType"]> = {},
): PropertyAssignment => ({
  propertyType: { code, label: code, dataType, ...rest },
  mandatory: false,
  ordinal: 1,
  showInEditView: true,
});

const ASSIGNMENTS = [
  assign("NAME", "VARCHAR"),
  assign("SIZE", "REAL"),
  assign("NOTES", "MULTILINE_VARCHAR", {
    metaData: { custom_widget: "Word Processor" },
  }),
  assign("REF", "OBJECT"),
  assign("POINTS", "ARRAY_REAL"),
  assign("TAGS", "VARCHAR", { multiValue: true }),
  assign("SHEET", "XML", { metaData: { custom_widget: "Spreadsheet" } }),
  assign("XMLCOMMENTS", "XML", { managedInternally: true }),
];

type Time = number | null;
const value = (
  code: string,
  content: string | number | number[],
  from: number,
  to: Time = null,
  author = ANNA,
): HistoryEntry => ({
  type: "value",
  code,
  value: content,
  from: at(from),
  to: to === null ? null : at(to),
  author,
});
const link = (
  relation: Extract<HistoryEntry, { type: "link" }>["relation"],
  permId: string,
  from: number,
  to: Time = null,
  author = ANNA,
): HistoryEntry => ({
  type: "link",
  relation,
  entity: { kind: relation === "dataset" ? "DATASET" : "OBJECT", permId },
  from: at(from),
  to: to === null ? null : at(to),
  author,
});

const store = (...entries: HistoryEntry[]): StoredHistory => ({
  kind: "OBJECT",
  permId: "o",
  code: "O",
  name: null,
  registrationDate: new Date(START),
  registrator: ANNA,
  frozen: false,
  assignments: ASSIGNMENTS,
  entries,
});

const read = (entries: HistoryEntry[], view: Partial<HistoryView> = {}) =>
  buildHistory(store(...entries), { ...DEFAULT_HISTORY_VIEW, ...view });

const entity = (permId: string) => ({ kind: "OBJECT", permId });

describe("saves", () => {
  it("shows the registration even without values", () => {
    expect(read([]).items).toMatchObject([
      { time: START, person: ANNA, isRegistration: true, changes: [] },
    ]);
  });

  it("puts everything saved at once into one item", () => {
    const { items } = read([
      value("NAME", "a", 0, 60),
      value("NAME", "b", 60, null, EVA),
      value("SIZE", 1, 60, null, EVA),
      link("parent", "p", 60, null, EVA),
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      time: at(60),
      person: EVA,
      changes: [
        { type: "property", code: "NAME", before: "a", after: "b" },
        { type: "property", code: "SIZE", before: null, after: 1 },
        { type: "links", added: { entities: [entity("p")], count: 1 } },
      ],
    });
    expect(items[1].changes).toMatchObject([{ before: null, after: "a" }]);
  });

  it("does not know who cleared a value or removed a link", () => {
    const { items } = read([
      value("NAME", "a", 0, 60),
      link("child", "c", 0, 120),
    ]);
    expect(items.slice(0, 2)).toMatchObject([
      { person: null, changes: [{ removed: { count: 1 } }] },
      { person: null, changes: [{ before: "a", after: null }] },
    ]);
  });

  it("shows a new order in an array, but not among several values", () => {
    const { items } = read([
      value("POINTS", [1, 2, 3], 0, 60),
      value("POINTS", [3, 2, 1], 60),
      value("TAGS", "a", 0, 60),
      value("TAGS", "b", 0, 60),
      value("TAGS", "b", 60),
      value("TAGS", "a", 60),
    ]);
    expect(items[0].changes).toMatchObject([
      { code: "POINTS", before: [1, 2, 3], after: [3, 2, 1] },
    ]);
  });

  it("keeps a single value of a multi-value property a list", () => {
    const { items } = read([value("TAGS", "a", 0)]);
    expect(items[0].changes).toMatchObject([{ before: null, after: ["a"] }]);
  });

  it("compares all values of a property with several", () => {
    const { items } = read([
      value("NAME", "a", 0),
      value("NAME", "b", 0, 60),
      value("NAME", "c", 60),
    ]);
    expect(items[0].changes).toMatchObject([
      { before: ["a", "b"], after: ["a", "c"] },
    ]);
  });

  it("leaves out what was stored again without a difference", () => {
    const { items } = read([
      value("NAME", "a", 0, 60),
      value("NAME", "b", 0, 60),
      value("NAME", "b", 60),
      value("NAME", "a", 60),
    ]);
    expect(items).toHaveLength(1);
  });

  it("does not take the way through the trash for a change", () => {
    const { items } = read([
      link("parent", "p", 0, 60),
      link("parent", "p", 0, null),
    ]);
    expect(items).toHaveLength(1);
    expect(items[0].changes).toMatchObject([{ added: { count: 1 } }]);
  });

  it("reads a new place as a move", () => {
    const { items } = read([link("place", "a", 0, 60), link("place", "b", 60)]);
    expect(items[0].changes).toEqual([
      { type: "move", from: entity("a"), to: entity("b") },
    ]);
  });
});

describe("changes", () => {
  it("compares long texts word by word, without their formatting", () => {
    const { items } = read([
      value("NOTES", "<p>one two</p>", 0, 60),
      value("NOTES", "<p>one <b>three</b></p>", 60, 120),
      value("NOTES", "<p><b>one</b> three</p>", 120),
    ]);
    // Within minutes of each other they would be one item.
    expect(items[0].changes).toEqual([
      { type: "opaque", code: "NOTES", reason: "formatting" },
    ]);
    expect(items[1].changes).toMatchObject([
      {
        type: "text",
        diff: {
          excerpt: [
            { kind: "same", text: "one " },
            { kind: "removed", text: "two" },
            { kind: "added", text: "three" },
          ],
        },
      },
    ]);
  });

  it("shows nothing of a spreadsheet", () => {
    const { items } = read([
      value("SHEET", "<DATA>a</DATA>", 0, 60),
      value("SHEET", "<DATA>b</DATA>", 60),
    ]);
    expect(items[0].changes).toEqual([
      { type: "opaque", code: "SHEET", reason: "spreadsheet" },
    ]);
  });

  it("shows the new comments of the log", () => {
    const entry = (text: string) =>
      `<commentEntry date="1" person="eva">${text}</commentEntry>`;
    const { items, counts } = read([
      value("XMLCOMMENTS", `<root>${entry("a")}</root>`, 0, 60),
      value("XMLCOMMENTS", `<root>${entry("a")}${entry("b")}</root>`, 60),
    ]);
    expect(items[0].changes).toEqual([
      {
        type: "comments",
        added: [{ date: new Date(1), userId: "eva", text: "b" }],
        removedCount: 0,
      },
    ]);
    expect(counts).toEqual({ comments: 1 });
  });

  it("counts the links it does not show", () => {
    const { items } = read(
      Array.from({ length: 142 }, (_, i) => link("content", `o${i}`, 60)),
    );
    const [change] = items[0].changes;
    expect(change.type === "links" && change.added.count).toBe(142);
    expect(change.type === "links" && change.added.entities).toHaveLength(20);
  });
});

describe("series", () => {
  it("sums up saves shortly after each other", () => {
    const { items } = read([
      value("SIZE", 1, 0, 60),
      value("SIZE", 2, 60, 65),
      value("SIZE", 3, 65),
      value("NAME", "a", 0, 70),
      value("NAME", "b", 70),
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      time: at(70),
      since: at(60),
      saveCount: 3,
      changes: [
        { code: "SIZE", before: 1, after: 3 },
        { code: "NAME", before: "a", after: "b" },
      ],
    });
    expect(items[0].saves).toHaveLength(3);
  });

  it("leaves out what is the same in the end", () => {
    const { items } = read([
      value("SIZE", 1, 0, 60),
      value("SIZE", 2, 60, 65),
      value("SIZE", 1, 65),
      link("parent", "p", 200, 205),
      link("parent", "q", 205),
    ]);
    expect(items[0]).toMatchObject({
      saveCount: 2,
      changes: [{ added: { entities: [entity("q")] }, removed: { count: 0 } }],
    });
    expect(items[1]).toMatchObject({ saveCount: 2, changes: [] });
  });

  it("ends with another person, a pause, or another category", () => {
    const by = (entries: HistoryEntry[]) =>
      read(entries).items.map(({ saveCount }) => saveCount);
    expect(
      by([value("NAME", "a", 60), value("SIZE", 1, 61, null, EVA)]),
    ).toEqual([1, 1, 1]);
    expect(by([value("NAME", "a", 60), value("SIZE", 1, 71)])).toEqual([
      1, 1, 1,
    ]);
    expect(by([value("NAME", "a", 60), link("dataset", "d", 61)])).toEqual([
      1, 1, 1,
    ]);
    // The registration stays an item of its own.
    expect(by([value("NAME", "a", 1)])).toEqual([1, 1]);
  });
});

describe("view", () => {
  const entries = [
    value("SIZE", 1, 0, 60),
    value("SIZE", 2, 60),
    value("NAME", "a", 60, null, EVA),
    link("dataset", "d", 120, null, EVA),
  ];

  it("hides categories, but never the registration", () => {
    const { items, counts } = read(entries, {
      hidden: ["properties", "datasets"],
    });
    expect(items).toMatchObject([{ isRegistration: true, changes: [] }]);
    expect(counts).toEqual({ properties: 1, datasets: 1 });
  });

  it("shows one property only", () => {
    const { items, fields } = read(entries, { field: "SIZE" });
    expect(items.map(({ changes }) => changes)).toMatchObject([
      [{ code: "SIZE", after: 2 }],
      [{ code: "SIZE", after: 1 }],
    ]);
    expect(fields.map(({ code }) => code)).toEqual(["NAME", "SIZE"]);
    expect(read(entries, { field: "NAME" }).items).toHaveLength(1);
  });

  it("shows every value of a property, also within a series", () => {
    const series = [value("SIZE", 1, 60, 61), value("SIZE", 2, 61)];
    expect(read(series).items).toHaveLength(2);
    expect(read(series, { field: "SIZE" }).items).toMatchObject([
      { saveCount: 1, saves: [] },
      { saveCount: 1, saves: [] },
    ]);
  });

  it("shows one person only", () => {
    const { items, people } = read([link("dataset", "d", 120, null, EVA)], {
      personId: "eva",
    });
    expect(items).toMatchObject([{ person: EVA }]);
    expect(people).toEqual([EVA, ANNA]);
  });

  it("says how many older items there are", () => {
    const { items, olderCount } = read(entries, { limit: 1 });
    expect(items).toHaveLength(1);
    expect(olderCount).toBe(2);
  });
});

it("finds the entities to name, also in object properties", () => {
  const history = read([value("REF", "r", 60), link("dataset", "d", 90)]);
  expect(getLinkedEntities(history)).toEqual([
    { kind: "DATASET", permId: "d" },
    { kind: "OBJECT", permId: "r" },
  ]);
});
