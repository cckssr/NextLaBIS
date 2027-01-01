import { describe, expect, it } from "vitest";

import {
  NUMBER_ERRORS,
  formatIntegerForDisplay,
  formatNumberForInput,
  parseIntegerInput,
  parseRawInteger,
} from "./numberFormat";

describe("parseIntegerInput", () => {
  it.each([
    ["42", 42n],
    ["-20", -20n],
    ["\u221220", -20n],
    ["1 588 000", 1588000n],
    ["007", 7n],
    ["-0", 0n],
    ["0e99", 0n],
    ["4.0", 4n],
    ["4,0", 4n],
    ["1e3", 1000n],
    ["1.5e3", 1500n],
    ["1500e-2", 15n],
    ["9.007199254740993 × 10¹⁵", 9007199254740993n],
    ["9223372036854775807", 9223372036854775807n],
    ["-9223372036854775808", -9223372036854775808n],
    ["", null],
  ])("reads %j", (text, value) => {
    expect(parseIntegerInput(text)).toEqual({ ok: true, value });
  });

  it.each([
    ["4.5", NUMBER_ERRORS.integer],
    ["15e-1", NUMBER_ERRORS.integer],
    ["abc", NUMBER_ERRORS.integer],
    ["1.234,5", NUMBER_ERRORS.twoSeparators],
    ["9223372036854775808", NUMBER_ERRORS.integerRange],
    ["-9223372036854775809", NUMBER_ERRORS.integerRange],
    ["1e999999999", NUMBER_ERRORS.integerRange],
  ])("rejects %j", (text, error) => {
    expect(parseIntegerInput(text)).toEqual({ ok: false, error });
  });
});

describe("parseRawInteger", () => {
  it("refuses a native number that JSON already rounded", () => {
    expect(parseRawInteger(42)).toEqual({ ok: true, value: 42n });
    expect(parseRawInteger(2 ** 53).ok).toBe(false);
    expect(parseRawInteger(4.5).ok).toBe(false);
    expect(parseRawInteger(true).ok).toBe(false);
  });
});

it("shows every digit, grouped only in view mode", () => {
  expect(formatIntegerForDisplay(-9007199254740993n)).toBe(
    "-9\u202F007\u202F199\u202F254\u202F740\u202F993",
  );
  expect(formatIntegerForDisplay(2026n)).toBe("2026");
  expect(formatNumberForInput(9007199254740993n)).toBe("9007199254740993");
});
