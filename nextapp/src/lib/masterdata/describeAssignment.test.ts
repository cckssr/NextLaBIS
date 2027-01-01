import { expect, it } from "vitest";

import type { PropertyAssignment } from "@/lib/properties/model";
import { describeDataType, describeRules } from "./describeAssignment";

it("names what limits the values", () => {
  expect(describeDataType({ dataType: "REAL" })).toBe("REAL");
  expect(
    describeDataType({
      dataType: "OBJECT",
      objectTypeCode: "XRD",
      multiValue: true,
    }),
  ).toBe("OBJECT (XRD), several values");
});

it("lists only the rules that apply", () => {
  const assignment: PropertyAssignment = {
    propertyType: { code: "A", label: "A", dataType: "VARCHAR" },
    mandatory: false,
    ordinal: 1,
    showInEditView: true,
  };
  expect(describeRules(assignment)).toEqual([]);
  expect(
    describeRules({
      ...assignment,
      mandatory: true,
      pattern: "1-5",
      patternType: "RANGES",
      showInEditView: false,
      plugin: { name: "sum", type: "DYNAMIC_PROPERTY" },
    }),
  ).toEqual([
    "Mandatory",
    "Ranges: 1-5",
    "Not in the edit form",
    "Set by the script sum",
  ]);
});
