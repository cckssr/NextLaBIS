import { describe, expect, it } from "vitest";

import { getFieldSpans, type FieldContent } from "./fieldSpans";

const short: FieldContent = { layout: "line", text: "4.2" };
const long: FieldContent = { layout: "line", text: "x".repeat(60) };
const longer: FieldContent = { layout: "line", text: "x".repeat(200) };
const note: FieldContent = { layout: "text", text: "One.\nTwo." };
const unsetNote: FieldContent = { layout: "text", text: null };
const page: FieldContent = { layout: "text", text: "word ".repeat(400) };
const json: FieldContent = { layout: "code", text: '{\n  "a": 1\n}' };
const xml: FieldContent = { layout: "code", text: "<a/>".repeat(20) };

describe("getFieldSpans", () => {
  it("gives short values one column and leaves the rest of the row free", () => {
    expect(getFieldSpans([short, short, short, short], 3)).toEqual([
      1, 1, 1, 1,
    ]);
  });

  it("puts a low block next to other fields", () => {
    expect(getFieldSpans([short, short, json, xml, short], 3)).toEqual([
      1, 1, 1, 2, 1,
    ]);
  });

  it("gives a high block the full width", () => {
    expect(getFieldSpans([short, page, short], 3)).toEqual([1, 3, 1]);
  });

  it("gives free columns to the value that wraps most", () => {
    expect(getFieldSpans([long, longer], 4)).toEqual([1, 3]);
    expect(getFieldSpans([long, note], 3)).toEqual([2, 1]);
  });

  it("gives free columns to a block if nothing wraps", () => {
    expect(getFieldSpans([short, note], 4)).toEqual([1, 3]);
    expect(getFieldSpans([short, unsetNote], 3)).toEqual([1, 2]);
  });

  it("gives a document the whole row, also a short one", () => {
    const document = { layout: "document", text: "ok" } as const;
    expect(getFieldSpans([short, document, short], 3)).toEqual([1, 3, 1]);
    expect(getFieldSpans([document], 1)).toEqual([1]);
  });

  it("has one column on a phone, and handles no fields", () => {
    expect(getFieldSpans([short, page, long], 1)).toEqual([1, 1, 1]);
    expect(getFieldSpans([], 3)).toEqual([]);
  });
});
