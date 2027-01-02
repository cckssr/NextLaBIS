import { describe, expect, it } from "vitest";

import { mockTrash } from "@/lib/mocks/mockTrash";
import {
  describeContents,
  filterTrash,
  getCode,
  getEntryName,
  getPlace,
  getSpaceCode,
  getSpaceCodes,
} from "./trash";

const ids = (filter: Partial<Parameters<typeof filterTrash>[1]>) =>
  filterTrash(mockTrash, { text: "", space: null, kind: null, ...filter }).map(
    ({ id }) => id,
  );

describe("parts of an identifier", () => {
  it.each([
    ["/LAB/PROJECT/A", "A", "/LAB/PROJECT", "LAB"],
    ["/LAB/A", "A", "/LAB", "LAB"],
    // A shared object.
    ["/A", "A", "", null],
    // A dataset.
    ["20260228-7", "20260228-7", "", null],
  ])("%s", (identifier, code, place, space) => {
    expect(getCode({ identifier })).toBe(code);
    expect(getPlace({ identifier })).toBe(place);
    expect(getSpaceCode({ identifier })).toBe(space);
  });
});

it("names an entry by its first entity", () => {
  expect(mockTrash.map(getEntryName)).toEqual([
    "XRD_OLD",
    "QD_21 and 2 more",
    "20260214093012345-812",
    "PRIMER_7",
  ]);
});

it("counts only what went along", () => {
  expect(mockTrash.map(describeContents)).toEqual([
    "12 objects, 1 dataset",
    "",
    "",
    "1 dataset",
  ]);
});

it("filters by text, space, and kind", () => {
  expect(getSpaceCodes(mockTrash)).toEqual(["BIOLAB", "NANOLAB"]);
  expect(ids({})).toHaveLength(4);
  expect(ids({ text: "qd_22" })).toEqual(["41"]);
  expect(ids({ text: "wrong sample" })).toEqual(["41"]);
  // In any order, and from different parts of the entry.
  expect(ids({ text: "numbers qd_22" })).toEqual(["41"]);
  expect(ids({ text: "qd_22 primer" })).toEqual([]);
  expect(ids({ space: "BIOLAB" })).toEqual(["17"]);
  expect(ids({ kind: "DATASET" })).toEqual(["30"]);
  expect(ids({ space: "BIOLAB", kind: "COLLECTION" })).toEqual([]);
});
