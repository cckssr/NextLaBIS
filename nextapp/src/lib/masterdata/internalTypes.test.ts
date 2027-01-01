import { describe, expect, it } from "vitest";

import type { PropertyAssignment } from "@/lib/properties/model";
import { canBeMandatory, canEditFields, isFilesType } from "./internalTypes";
import type { EntityTypeDetails } from "./model";

const assignment = (
  settings: Partial<PropertyAssignment> = {},
): PropertyAssignment => ({
  propertyType: { code: "NOTE", label: "Note", dataType: "VARCHAR" },
  mandatory: false,
  showInEditView: true,
  ordinal: 1,
  ...settings,
});

const filesType: EntityTypeDetails = {
  kind: "DATASET",
  code: "FILES",
  isInternal: true,
  assignments: [],
  entityCount: 0,
  limitedPropertyTypes: [],
  settings: {},
};

describe("isFilesType", () => {
  it("knows the type of openBIS, not one of the same name", () => {
    expect(isFilesType(filesType)).toBe(true);
    expect(isFilesType({ ...filesType, isInternal: false })).toBe(false);
    expect(isFilesType({ ...filesType, kind: "OBJECT" })).toBe(false);
  });
});

describe("canEditFields", () => {
  it("needs a property to remove from the type for files", () => {
    const withFields = (...assignments: PropertyAssignment[]) =>
      canEditFields({ ...filesType, assignments });
    expect(withFields()).toBe(false);
    expect(withFields(assignment({ managedInternally: true }))).toBe(false);
    expect(withFields(assignment())).toBe(true);
  });

  it("allows every other type", () => {
    expect(canEditFields({ ...filesType, code: "RAW_DATA" })).toBe(true);
  });
});

describe("canBeMandatory", () => {
  it("follows openBIS 7 for internal types", () => {
    const internal = { isInternal: true };
    expect(canBeMandatory(internal, undefined, true)).toBe(false);
    expect(canBeMandatory(internal, assignment(), true)).toBe(false);
    expect(
      canBeMandatory(internal, assignment({ mandatory: true }), true),
    ).toBe(true);
    expect(canBeMandatory(internal, undefined, false)).toBe(true);
    expect(canBeMandatory({ isInternal: false }, undefined, true)).toBe(true);
  });
});
