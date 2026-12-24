import { describe, expect, it } from "vitest";

import {
  findPatternErrors,
  getPatternError,
  toJavaDoubleText,
} from "./assignmentPattern";
import type {
  PropertyAssignment,
  PropertyDataType,
  PropertyPatternType,
} from "./model";

function assignment(
  patternType: PropertyPatternType,
  pattern: string,
  dataType: PropertyDataType = "VARCHAR",
  code = "P",
): PropertyAssignment {
  return {
    propertyType: { code, label: code, dataType },
    mandatory: false,
    ordinal: 1,
    showInEditView: true,
    pattern,
    patternType,
  };
}

/**
 * Pattern type, pattern, texts openBIS accepts and texts it rejects. The
 * results are those of `PatternCompiler` in the server of openBIS 7.1.0.
 */
const SERVER_CASES: [PropertyPatternType, string, string[], string[]][] = [
  ["VALUES", '"5", "10", "20"', ["5", "10"], ["5.0", "15", " 5"]],
  ["VALUES", '"a b",“c”', ["a b", "c"], ['"c"', "a", "A b"]],
  ["VALUES", '"a\\,b"', ["a\\,b"], ["a,b"]],
  ["VALUES", '"a.b",', ["a.b"], ["axb"]],
  [
    "RANGES",
    "1-10, 12-15",
    ["1", "10", "010", "10.5", "12", "15.99"],
    ["0", "11", "11.0", "16", "1.0E1", "+5", "-1", "1."],
  ],
  [
    "RANGES",
    "-100-100",
    ["-100", "-100.7", "0", "-0", "-0.5", "0.5", "100.5", "00100"],
    ["-101", "101", "1.0E-5", "1.0E7"],
  ],
  ["RANGES", "-10--5", ["-10", "-5", "-5.5", "-10.5"], ["-4", "-11", "-05"]],
  ["RANGES", "-10-0", ["-10", "0", "-0.5", "000"], ["0.5", "1", "-00"]],
  ["RANGES", "(-5)-(5)", ["-5", "5"], ["6"]],
  ["RANGES", "10-1", ["1", "5", "10"], ["11"]],
  ["RANGES", "1 - 1 000", ["1", "1000"], ["1001"]],
  ["PATTERN", "SP-[0-9]+", ["SP-7"], ["XX-7", "SP-7 ", "xSP-7"]],
  ["PATTERN", "^INV-[0-9]{6}$", ["INV-000123"], ["INV-1", "INV-000123\n"]],
  ["PATTERN", "a|b", ["a", "b"], ["ab", "xb"]],
  ["PATTERN", "(\\w+)\\.(?:csv|tsv)", ["run_1.csv"], ["run 1.csv", "a.txt"]],
  ["PATTERN", "a.c", ["abc", "a\u{1F600}c"], ["a\nc", "a\u0085c"]],
  ["PATTERN", "a\\sb", ["a b", "a\tb"], ["a\u00a0b"]],
  ["PATTERN", "(?!0)\\d{2,3}", ["10", "999"], ["01", "1"]],
  ["PATTERN", "[^\\d\\-]+", ["ab"], ["a-b", "a1"]],
];

describe("getPatternError", () => {
  it.each(SERVER_CASES)(
    "decides %s %s like openBIS",
    (patternType, pattern, accepted, rejected) => {
      const check = (text: string) =>
        getPatternError(assignment(patternType, pattern), text);
      expect(accepted.filter((text) => check(text) !== null)).toEqual([]);
      expect(rejected.filter((text) => check(text) === null)).toEqual([]);
    },
  );

  it.each([
    ["possessive quantifiers", "a++"],
    ["inline flags", "(?i)abc"],
    ["Unicode classes", "\\p{L}+"],
    ["back references", "(a)\\1"],
    ["word boundaries", "\\babc"],
    ["quoted parts", "\\Qa.b\\E"],
    ["intersections of classes", "[a-z&&[^b]]"],
    ["`$` before more of the pattern", "a$\\n?"],
    ["whitespace followed by a hyphen", "[\\s-x]"],
  ])("leaves %s to the server", (_name, pattern) => {
    expect(getPatternError(assignment("PATTERN", pattern), "?")).toBeNull();
  });

  it.each([
    ["VALUES", "5, 10, 20"],
    ["RANGES", "1.5-3"],
    ["PATTERN", "(a"],
    ["NONE", "a"],
    ["VALUES", " "],
  ] as const)("does not check %s %j, which is no rule", (type, pattern) => {
    expect(getPatternError(assignment(type, pattern), "?")).toBeNull();
  });

  it("checks no unset value, no list and no multi-value property", () => {
    const rule = assignment("PATTERN", "a+");
    expect(getPatternError(rule, null)).toBeNull();
    expect(getPatternError(rule, " ")).toBeNull();
    expect(getPatternError(rule, ["b"])).toBeNull();
    const multiValue = {
      ...rule,
      propertyType: { ...rule.propertyType, multiValue: true },
    };
    expect(getPatternError(multiValue, "b")).toBeNull();
  });

  it("checks a REAL as openBIS stores it", () => {
    const range = assignment("RANGES", "0-10", "REAL");
    expect(getPatternError(range, "10")).toBeNull();
    // Stored as 1.0E-4, which is in no range.
    expect(getPatternError(range, "0.0001")).toBe("Allowed range: 0 to 10");
    expect(
      getPatternError(assignment("VALUES", '"5.0"', "REAL"), "5"),
    ).toBeNull();
  });

  it("leaves a TIMESTAMP to the server, which writes it in its time zone", () => {
    expect(
      getPatternError(assignment("PATTERN", "a", "TIMESTAMP"), "2026-01-01"),
    ).toBeNull();
  });

  it.each([
    ["VALUES", '"5", "10"', "Allowed values: 5, 10"],
    [
      "VALUES",
      '"1","2","3","4","5","6","7","8","9"',
      "Allowed values: 1, 2, 3, 4, 5, 6, 7, 8, …",
    ],
    ["RANGES", "1-10,(-5)-(-1)", "Allowed range: 1 to 10, -5 to -1"],
    ["PATTERN", "^TT-[0-9]{4}$", "Required format: TT-[0-9]{4}"],
  ] as const)("names the rule of %s %s", (type, pattern, message) => {
    expect(getPatternError(assignment(type, pattern), "?")).toBe(message);
  });
});

describe("findPatternErrors", () => {
  it("reports only values that are about to be saved", () => {
    const assignments = [
      assignment("PATTERN", "a", "VARCHAR", "CHANGED"),
      assignment("PATTERN", "a", "VARCHAR", "UNSET"),
      assignment("PATTERN", "a", "VARCHAR", "UNCHANGED"),
    ];
    expect(
      findPatternErrors(assignments, { CHANGED: "b", UNSET: null }),
    ).toEqual({ CHANGED: "Required format: a" });
  });
});

describe("toJavaDoubleText", () => {
  it.each([
    [5, "5.0"],
    [-0, "-0.0"],
    [0.001, "0.001"],
    [0.0001, "1.0E-4"],
    [1.25e-9, "1.25E-9"],
    [9999999.5, "9999999.5"],
    [1e7, "1.0E7"],
    [-1.5e21, "-1.5E21"],
  ])("writes %s as %s", (value, text) => {
    expect(toJavaDoubleText(value)).toBe(text);
  });
});
