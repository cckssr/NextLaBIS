import { describe, expect, it } from "vitest";

import {
  objectDetailAssignments,
  specialCaseAssignments,
} from "@/lib/mocks/mockObjectDetail";
import type { PropertyAssignment, RawPropertyValue } from "../model";
import { getPropertyLock, isCommentLog } from "./propertyAccess";

function lockOf(code: string) {
  const assignment = objectDetailAssignments.find(
    (candidate) => candidate.propertyType.code === code,
  );
  if (!assignment) throw new Error(`No mock assignment ${code}`);
  return getPropertyLock(assignment);
}

describe("getPropertyLock", () => {
  it.each([
    [["CdSe-1", "a; b"], null],
    [["a\nb"], "lossy"],
    [["a", ""], "lossy"],
    [[" a"], "lossy"],
    [Array.from({ length: 1001 }, () => "a"), "long"],
  ])("tells whether the texts %j can be edited", (raw, reason) => {
    const assignment = objectDetailAssignments.find(
      (a) => a.propertyType.code === "QUANTUM_DOT_SAMPLE.SYNONYMS",
    )!;
    expect(getPropertyLock(assignment, raw)).toBe(reason);
  });

  it.each([
    ["VARCHAR", ["a", "b"], null],
    ["VARCHAR", ["a", ""], "lossy"],
    ["VARCHAR", ["a\nb"], "lossy"],
    ["VARCHAR", Array.from({ length: 201 }, () => "a"), "many"],
    ["ARRAY_STRING", [["a"], ["b "]], "lossy"],
    ["ARRAY_INTEGER", [Array.from({ length: 1001 }, () => 1)], "long"],
    ["OBJECT", Array.from({ length: 201 }, () => "a"), null],
    ["MULTILINE_VARCHAR", ["a"], "unsupported"],
    ["XML", ["<a/>"], "unsupported"],
    ["JSON", ["{}"], "unsupported"],
  ] as const)(
    "tells whether several %s can be edited",
    (dataType, raw, reason) => {
      const [assignment] = objectDetailAssignments;
      const propertyType = {
        code: "X",
        label: "X",
        dataType,
        multiValue: true,
      };
      expect(
        getPropertyLock(
          { ...assignment, propertyType },
          raw as unknown as RawPropertyValue,
        ),
      ).toBe(reason);
    },
  );

  it.each([
    ["QUANTUM_DOT_SAMPLE.BAND_GAP_EV", "computed"],
    ["QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL", "hidden"],
    ["QUANTUM_DOT_SAMPLE.SPECTRUM_TABLE", "unsupported"],
  ])("locks %s (%s)", (code, reason) => {
    expect(lockOf(code)).toBe(reason);
  });

  it.each([
    "QUANTUM_DOT_SAMPLE.SAMPLE_NAME",
    "QUANTUM_DOT_SAMPLE.TEM_OPERATOR",
    "QUANTUM_DOT_SAMPLE.SHELL_MATERIALS",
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

describe("isCommentLog", () => {
  const log: PropertyAssignment = {
    propertyType: {
      code: "XMLCOMMENTS",
      label: "Comments",
      dataType: "XML",
      managedInternally: true,
    },
    mandatory: false,
    ordinal: 1,
    showInEditView: true,
  };
  const withType = (change: Partial<PropertyAssignment["propertyType"]>) => ({
    ...log,
    propertyType: { ...log.propertyType, ...change },
  });

  it("finds the comments on openBIS 7 and 20.10, and keeps them out of forms", () => {
    for (const assignment of [log, withType({ code: "$XMLCOMMENTS" })]) {
      expect(isCommentLog(assignment)).toBe(true);
      expect(getPropertyLock(assignment)).toBe("hidden");
    }
  });

  it("leaves a property of the lab alone", () => {
    const own = withType({ managedInternally: false });
    expect(isCommentLog(own)).toBe(false);
    expect(getPropertyLock(own)).toBeNull();
    expect(isCommentLog(withType({ code: "MY.XMLCOMMENTS" }))).toBe(false);
  });
});
