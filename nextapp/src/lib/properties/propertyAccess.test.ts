import { describe, expect, it } from "vitest";

import {
  objectDetailAssignments,
  specialCaseAssignments,
} from "../mocks/mockObjectDetail";
import type { PropertyAssignment } from "./model";
import { getPropertyLock } from "./propertyAccess";

function lockOf(code: string) {
  const assignment = objectDetailAssignments.find(
    (candidate) => candidate.propertyType.code === code,
  );
  if (!assignment) throw new Error(`No mock assignment ${code}`);
  return getPropertyLock(assignment);
}

describe("getPropertyLock", () => {
  it.each([
    ["BAND_GAP_EV", "computed"],
    ["LEGACY_MATERIAL", "hidden"],
    ["SHELL_MATERIALS", "unsupported"],
    ["SYNONYMS", "unsupported"],
    ["SPECTRUM_TABLE", "unsupported"],
  ])("locks %s (%s)", (code, reason) => {
    expect(lockOf(code)).toBe(reason);
  });

  it.each(["SAMPLE_NAME", "TEM.OPERATOR", "MEASUREMENT_SETTINGS"])(
    "leaves %s editable",
    (code) => {
      expect(lockOf(code)).toBeNull();
    },
  );

  it("does not lock a property type of the internal namespace", () => {
    expect(lockOf("BATCH_NUMBER")).toBeNull();
  });

  it("locks managed properties and MATERIAL references", () => {
    const base: PropertyAssignment = specialCaseAssignments[2];
    expect(
      getPropertyLock({
        ...base,
        plugin: { name: "LOG", type: "MANAGED_PROPERTY" },
      }),
    ).toBe("managed");
    expect(
      getPropertyLock({
        ...base,
        propertyType: { ...base.propertyType, dataType: "MATERIAL" },
      }),
    ).toBe("legacy");
  });

  it("leaves XML without the spreadsheet widget editable", () => {
    const base: PropertyAssignment = specialCaseAssignments[2];
    expect(
      getPropertyLock({
        ...base,
        propertyType: { ...base.propertyType, dataType: "XML" },
      }),
    ).toBeNull();
  });
});
