import { describe, expect, it } from "vitest";

import {
  objectDetailAssignments,
  specialCaseAssignments,
} from "../../mocks/mockObjectDetail";
import type { PropertyAssignment } from "../model";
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
    ["QUANTUM_DOT_SAMPLE.BAND_GAP_EV", "computed"],
    ["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL", "hidden"],
    ["QUANTUM_DOT_SAMPLE.SHELL_MATERIALS", "unsupported"],
    ["QUANTUM_DOT_SAMPLE.SYNONYMS", "unsupported"],
    ["QUANTUM_DOT_SAMPLE.SPECTRUM_TABLE", "unsupported"],
  ])("locks %s (%s)", (code, reason) => {
    expect(lockOf(code)).toBe(reason);
  });

  it.each([
    "QUANTUM_DOT_SAMPLE.SAMPLE_NAME",
    "QUANTUM_DOT_SAMPLE.TEM_OPERATOR",
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
  ])("leaves %s editable", (code) => {
    expect(lockOf(code)).toBeNull();
  });

  it("does not lock a property type of the internal namespace", () => {
    expect(lockOf("QUANTUM_DOT_SAMPLE.BATCH_NUMBER")).toBeNull();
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
