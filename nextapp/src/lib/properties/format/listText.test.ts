import { describe, expect, it } from "vitest";

import { normalizeTextInput } from "../codecs/textCodecs";
import { parseLineList, parseNumberList, SEMICOLON_HINT } from "./listText";
import { parseIntegerInput, parseNumberInput } from "./numberFormat";

const reals = (text: string) => parseNumberList(text, parseNumberInput);

describe("parseNumberList", () => {
  it.each([
    ["1.5; 2.5; 5", [1.5, 2.5, 5]],
    ["1,5;2,5", [1.5, 2.5]],
    ["1.5\n2.5\n", [1.5, 2.5]],
    ["1.5\t2.5\t3", [1.5, 2.5, 3]],
    ["1; 2;\n3; ", [1, 2, 3]],
    ["[1.5, 2.5, 3e-2]", [1.5, 2.5, 0.03]],
    ["12\u202F345; −5; 1.5 × 10⁻³", [12345, -5, 0.0015]],
    ["7", [7]],
    ["1.5 2.5  3,5", [1.5, 2.5, 3.5]],
    ["1 -2 1.5 × 10⁻³ 4", [1, -2, 0.0015, 4]],
    [" 1 ; 2 \n 3 \t 4 ", [1, 2, 3, 4]],
    ["[1.5 2.5]", [1.5, 2.5]],
  ])("reads %j", (text, value) => {
    expect(reals(text)).toEqual({ ok: true, value });
  });

  it.each(["", "  ", ";", "\n\n", "[]"])("reads %j as unset", (text) => {
    expect(reals(text)).toEqual({ ok: true, value: null });
  });

  it("names every entry that is no number, with its place", () => {
    expect(reals("412.5; 58x.1; 631; n/a")).toEqual({
      ok: false,
      error: "Entry 2 (58x.1): Enter a number, e.g. 1.5, 1,5 or 1.5e-3",
      ranges: [
        { start: 7, end: 12 },
        { start: 19, end: 22 },
      ],
    });
    expect(reals(" [1, x]")).toMatchObject({ ranges: [{ start: 5, end: 6 }] });
  });

  it("takes a space for a separator, also in what could be one number", () => {
    expect(reals("12 345")).toEqual({ ok: true, value: [12, 345] });
    // Digits grouped with a no-break space, e.g. copied from a web page.
    expect(reals("12\u00A0345")).toEqual({ ok: true, value: [12345] });
  });

  it("does not take a comma for a separator", () => {
    for (const text of ["1,2,3", "1, 2", "1,5, 2,5", "[1, 2 3]"])
      expect(reals(text)).toMatchObject({
        ok: false,
        error: expect.stringContaining(SEMICOLON_HINT),
      });
  });

  it("does not skip an empty cell between others", () => {
    expect(reals("1\n\n3")).toMatchObject({
      ok: false,
      error: "Entry 2: The entry is empty",
    });
  });

  it("keeps large whole numbers exact", () => {
    expect(parseNumberList("9007199254740993; 5", parseIntegerInput)).toEqual({
      ok: true,
      value: [9007199254740993n, 5n],
    });
  });
});

it("reads a text per line, with its commas and semicolons", () => {
  const parse = (text: string) =>
    parseLineList(text, (line) => ({
      ok: true,
      value: normalizeTextInput(line),
    }));
  expect(parse("Wilson, Alice\n\n a; b \r\nc")).toEqual({
    ok: true,
    value: ["Wilson, Alice", "a; b", "c"],
  });
  expect(parse(" \n")).toEqual({ ok: true, value: null });
});
