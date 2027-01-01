import { expect, it } from "vitest";

import type {
  PropertyDataType,
  PropertyPatternType,
} from "@/lib/properties/model";
import {
  getPatternError,
  getPatternHelp,
  getPatternTypes,
} from "./patternHelp";

const DATA_TYPES: PropertyDataType[] = [
  "VARCHAR",
  "MULTILINE_VARCHAR",
  "INTEGER",
  "REAL",
  "DATE",
  "TIMESTAMP",
  "HYPERLINK",
];

const errorOf = (
  patternType: PropertyPatternType,
  pattern?: string,
  dataType: PropertyDataType = "VARCHAR",
) =>
  getPatternError({
    patternType,
    pattern,
    propertyType: { code: "A", label: "A", dataType },
  });

it("offers ranges only for numbers, unless someone has chosen them", () => {
  const offers = (dataType: PropertyDataType, now: PropertyPatternType) =>
    getPatternTypes(dataType, now).some(({ value }) => value === "RANGES");
  expect(DATA_TYPES.filter((type) => offers(type, "NONE"))).toEqual([
    "INTEGER",
    "REAL",
  ]);
  expect(offers("VARCHAR", "RANGES")).toBe(true);
  expect(getPatternTypes("TIMESTAMP", "NONE").map((t) => t.value)).toEqual([
    "NONE",
    "PATTERN",
  ]);
});

it("has only examples that can be saved", () => {
  for (const dataType of DATA_TYPES)
    for (const kind of ["PATTERN", "RANGES", "VALUES"] as const)
      for (const { pattern } of getPatternHelp(kind, dataType).examples)
        expect(errorOf(kind, pattern, dataType)).toBeNull();
});

it("finds what openBIS refuses, or what no value would fit", () => {
  expect(errorOf("NONE")).toBeNull();
  expect(errorOf("RANGES", " ")).toBe("Enter a value");
  for (const pattern of ["1-10,20-30,", "-10-5", "(-10)-(-5)", "1 - 10"])
    expect(errorOf("RANGES", pattern)).toBeNull();
  for (const pattern of ["5", "1-10; 20-30", "0.5-1.5", "a-b"])
    expect(errorOf("RANGES", pattern)).toMatch(/whole numbers/);
  expect(errorOf("VALUES", '"low","high",')).toBeNull();
  for (const pattern of ["low", '"low"; "high"', '"low" "high"', '"a, b"'])
    expect(errorOf("VALUES", pattern)).toMatch(/quotation marks/);
  expect(errorOf("VALUES", '"5"', "REAL")).toBe('Write "5" as "5.0"');
});

it("leaves alone what openBIS has already", () => {
  const stored = { pattern: "low", patternType: "VALUES" as const };
  const propertyType = { code: "A", label: "A", dataType: "VARCHAR" as const };
  expect(getPatternError({ ...stored, propertyType }, stored)).toBeNull();
});
