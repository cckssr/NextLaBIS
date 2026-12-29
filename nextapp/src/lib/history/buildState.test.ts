import { describe, expect, it } from "vitest";

import type { PropertyAssignment, PropertyDataType } from "../properties/model";
import { buildState, getReferencedIds, getValuesAt } from "./buildState";
import type { HistoryEntry, StoredHistory } from "./model";

const HOUR = 3_600_000;
const START = Date.UTC(2026, 0, 1, 9);
const at = (hours: number) => START + hours * HOUR;
const ANNA = { userId: "anna" };

const assign = (
  code: string,
  dataType: PropertyDataType,
  rest: Partial<PropertyAssignment> = {},
): PropertyAssignment => ({
  propertyType: { code, label: code, dataType },
  mandatory: false,
  ordinal: 1,
  showInEditView: true,
  ...rest,
});

const period = (from: number, to: number | null) => ({
  from: at(from),
  to: to === null ? null : at(to),
  author: ANNA,
});
const value = (
  code: string,
  content: string,
  from: number,
  to: number | null = null,
): HistoryEntry => ({
  ...period(from, to),
  type: "value",
  code,
  value: content,
});
const link = (
  relation: Extract<HistoryEntry, { type: "link" }>["relation"],
  permId: string,
  from: number,
  to: number | null = null,
): HistoryEntry => ({
  ...period(from, to),
  type: "link",
  relation,
  entity: { kind: "OBJECT", permId },
});

const store = (...entries: HistoryEntry[]): StoredHistory => ({
  kind: "OBJECT",
  permId: "o",
  code: "O",
  name: null,
  registrationDate: new Date(START),
  registrator: ANNA,
  frozen: false,
  assignments: [
    assign("NAME", "VARCHAR"),
    assign("SIZE", "REAL"),
    assign("NOTES", "MULTILINE_VARCHAR"),
    assign("REF", "OBJECT"),
    assign("SUM", "REAL", {
      plugin: { name: "sum", type: "DYNAMIC_PROPERTY" },
    } as Partial<PropertyAssignment>),
  ],
  entries,
});

const read = (hours: number, ...entries: HistoryEntry[]) => {
  const state = buildState(store(...entries), at(hours));
  if (!state) throw new Error("No state");
  return state;
};

describe("values", () => {
  const sizes = [value("SIZE", "4", 0, 2), value("SIZE", "5", 2)];

  it("changes in the moment of the save", () => {
    expect(read(1.99, ...sizes).properties).toEqual({ SIZE: "4" });
    expect(read(2, ...sizes).properties).toEqual({ SIZE: "5" });
  });

  it("compares with today", () => {
    expect(read(1, ...sizes, value("NAME", "a", 0)).differences).toEqual({
      SIZE: { type: "property", code: "SIZE", before: "4", after: "5" },
    });
    expect(read(3, ...sizes).differences).toEqual({});
  });

  it("knows what was empty then, and what is empty today", () => {
    const { differences } = read(
      1,
      value("NAME", "a", 0, 2),
      value("SIZE", "4", 2),
    );
    expect(differences).toMatchObject({
      NAME: { before: "a", after: null },
      SIZE: { before: null, after: "4" },
    });
  });

  it("compares long texts word by word", () => {
    const { differences } = read(
      1,
      value("NOTES", "Heated to 280 °C", 0, 2),
      value("NOTES", "Heated to 300 °C", 2),
    );
    expect(differences.NOTES).toMatchObject({ type: "text" });
  });

  it("keeps several values together", () => {
    const entries = [value("NAME", "a", 0, 2), value("NAME", "b", 0)];
    expect(getValuesAt(store(...entries), at(1))).toEqual({ NAME: ["a", "b"] });
  });

  it("leaves out computed values, but not those of former properties", () => {
    const state = read(1, value("SUM", "9", 0), value("GONE", "x", 0));
    expect(state.properties).toEqual({ GONE: "x" });
    expect(state.computed).toEqual(["SUM"]);
    expect(state.assignments.map((a) => a.propertyType.code)).not.toContain(
      "SUM",
    );
  });

  it("names the objects of both values", () => {
    expect(
      getReferencedIds(read(1, value("REF", "p", 0, 2), value("REF", "q", 2))),
    ).toEqual(["p", "q"]);
  });
});

it("tells which links were added and removed since", () => {
  const { links } = read(
    1,
    link("parent", "a", 0),
    link("parent", "b", 0, 2),
    link("parent", "c", 2),
    link("child", "d", 2),
  );
  const ids = (shown: { entities: { permId: string }[] }) =>
    shown.entities.map(({ permId }) => permId);
  expect(
    links.map(({ relation, then, addedSince, removedSince }) => [
      relation,
      ids(then),
      ids(addedSince),
      ids(removedSince),
    ]),
  ).toEqual([
    ["parent", ["a", "b"], ["c"], ["b"]],
    ["child", [], ["d"], []],
  ]);
});

describe("neighbours", () => {
  // Registered, one save after 2 hours, and three in a row after 5.
  const entries = [
    value("SIZE", "1", 0, 2),
    value("SIZE", "2", 2, 5),
    value("SIZE", "3", 5, 5.1),
    value("SIZE", "4", 5.1, 5.2),
    value("SIZE", "5", 5.2),
  ];
  const neighbours = (hours: number) => {
    const { olderTime, newerTime } = read(hours, ...entries);
    return [olderTime, newerTime].map(
      (time) => time && Math.round(((time - START) / HOUR) * 10) / 10,
    );
  };

  it("are the items of the history", () => {
    expect(neighbours(0)).toEqual([null, 2]);
    expect(neighbours(2)).toEqual([0, 5.2]);
    expect(neighbours(5.2)).toEqual([2, null]);
  });

  it("are right between and within items", () => {
    expect(neighbours(3)).toEqual([0, 5.2]);
    expect(neighbours(5.1)).toEqual([2, 5.2]);
  });
});

it("has no state before the registration", () => {
  expect(buildState(store(), START - 1)).toBeNull();
});
