import { describe, expect, it } from "vitest";

import type { PropertyDataType } from "./model";
import { readRepeatedEntries, toEntriesText } from "./repeatedEntries";

const type = (dataType: PropertyDataType) => ({
  code: "X",
  label: "X",
  dataType,
});

describe("readRepeatedEntries", () => {
  it("takes typed values as they are", () => {
    expect(readRepeatedEntries(type("INTEGER"), [1n, 2n])).toEqual([
      { value: 1n },
      { value: 2n },
    ]);
    expect(readRepeatedEntries(type("INTEGER"), null)).toEqual([]);
  });

  it("finds the entries that do not parse", () => {
    expect(readRepeatedEntries(type("INTEGER"), null, "12\n8x\n90")).toEqual([
      { value: 12n },
      {
        value: null,
        invalid: { text: "8x", error: expect.stringContaining("8x") },
      },
      { value: 90n },
    ]);
  });
});

it.each([
  ["REAL", [{ value: 1.5 }], "2,x"],
  ["BOOLEAN", [{ value: true }, { value: false }], "yes?"],
  ["ARRAY_INTEGER", [{ value: [1n, 2n] }, { value: [3n] }], "4; 5x"],
  [
    "ARRAY_TIMESTAMP",
    [{ value: ["2026-02-13T08:15:00+00:00", "2026-02-13T13:40:00+00:00"] }],
    "2026-02-14T08:15:00+00:00\n2026-02-",
  ],
] as const)("keeps %s in a draft", (dataType, valid, wrong) => {
  const entries = [
    ...valid,
    { value: null, invalid: { text: wrong, error: "…" } },
  ];
  const text = toEntriesText(type(dataType), entries);
  expect(readRepeatedEntries(type(dataType), null, text)).toEqual([
    ...valid,
    { value: null, invalid: { text: wrong, error: expect.any(String) } },
  ]);
});

it("lets no empty line split an array", () => {
  const entry = {
    value: null,
    invalid: { text: "2026-02-\n\n2026-03-", error: "…" },
  };
  const text = toEntriesText(type("ARRAY_TIMESTAMP"), [entry]);
  expect(readRepeatedEntries(type("ARRAY_TIMESTAMP"), null, text)).toHaveLength(
    1,
  );
});
