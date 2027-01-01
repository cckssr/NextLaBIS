import { describe, expect, it } from "vitest";

import { listCodec, setCodec } from "./listCodec";
import { integerCodec, realCodec } from "./numericCodecs";
import { varcharCodec } from "./textCodecs";
import { vocabularyCodec } from "./vocabularyCodecs";
import { listValueCases } from "../../mocks/propertyValueCases";

const reals = listCodec(realCodec, "; ");

describe("listCodec", () => {
  it("reads the forms openBIS and older clients send", () => {
    expect(reals.parse([1.5, 0.25])).toEqual({ ok: true, value: [1.5, 0.25] });
    expect(reals.parse([...listValueCases.ARRAY_REAL.legacyStrings])).toEqual({
      ok: true,
      value: [412.5, 587.1],
    });
    expect(reals.parse([])).toEqual({ ok: true, value: null });
  });

  it("writes texts, so that a large whole number stays exact", () => {
    const integers = listCodec(integerCodec, "; ");
    const parsed = integers.parse(["9007199254740993", 5]);
    expect(parsed.ok && integers.serialize(parsed.value)).toEqual([
      "9007199254740993",
      "5",
    ]);
    expect(integers.serialize(null)).toBeNull();
    expect(integers.serialize([])).toBeNull();
  });

  it("names the entry that is wrong or empty", () => {
    expect(reals.parse([1, "NaN"])).toEqual({
      ok: false,
      error: 'Entry 2: Stored value "NaN" is not a number',
    });
    expect(listCodec(varcharCodec, "\n").parse(["a", ""])).toMatchObject({
      error: "Entry 2: The entry is empty",
    });
  });

  it("compares entry by entry, in order", () => {
    expect(reals.isSame?.([1, 2], [1, 2])).toBe(true);
    expect(reals.isSame?.([1, 2], [2, 1])).toBe(false);
    expect(reals.isSame?.([1], [1, 2])).toBe(false);
  });
});

describe("setCodec", () => {
  const { isSame } = setCodec(vocabularyCodec, "; ");
  it.each([
    [["a", "b"], ["b", "a"], true],
    [["a", "a"], ["a"], true],
    [["a", "b"], ["a"], false],
    [["a", "a"], ["a", "b"], false],
  ])("compares %j and %j without order and duplicates", (a, b, same) => {
    expect(isSame?.(a, b)).toBe(same);
  });
});
