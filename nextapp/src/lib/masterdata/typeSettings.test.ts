import { expect, it } from "vitest";

import type { PropertyDataType } from "@/lib/properties/model";
import {
  changePropertyTypeMock,
  createEntityTypeMock,
  createPropertyTypeMock,
  deleteEntityTypeMock,
  deletePropertyTypeMock,
  getEntityTypeMock,
  getPropertyTypeMock,
  saveTypeFieldsMock,
} from "./mockProvider";
import {
  parseNewEntityType,
  parsePropertyType,
  parsePropertyTypeChanges,
} from "./parseTypeSettings";
import { NO_ANSWERS } from "./typeFields";
import {
  checkEntityType,
  checkPropertyType,
  cleanPropertyType,
  EMPTY_ENTITY_TYPE,
  EMPTY_PROPERTY_TYPE,
  findChanges,
  getNextDataTypes,
  suggestCode,
} from "./typeSettings";

it("makes a code of a label", () => {
  expect(suggestCode("Wavelength (nm)")).toBe("WAVELENGTH_NM");
  expect(suggestCode("Größe é – α")).toBe("GROESSE_E");
});

it("offers only data types that keep the meaning of values", () => {
  const next = (dataType: PropertyDataType, multiValue = false) =>
    getNextDataTypes({ dataType, multiValue });
  expect(next("INTEGER")).toContain("REAL");
  expect(next("VARCHAR")).toEqual(["VARCHAR", "MULTILINE_VARCHAR"]);
  expect(next("REAL")).not.toContain("INTEGER");
  expect(next("ARRAY_REAL")).toEqual(["ARRAY_REAL"]);
  // No field can edit several long texts.
  expect(next("VARCHAR", true)).toEqual(["VARCHAR"]);
});

it("finds what openBIS would refuse", () => {
  expect(checkPropertyType(EMPTY_PROPERTY_TYPE)).toEqual({
    code: "Required",
    label: "Required",
    description: "Required",
  });
  expect(
    checkPropertyType({
      ...EMPTY_PROPERTY_TYPE,
      code: "Ä B",
      label: "x",
      description: "x",
      dataType: "CONTROLLEDVOCABULARY",
    }),
  ).toEqual({
    code: expect.stringContaining("letters"),
    vocabularyCode: "Required",
  });
  const long = { ...EMPTY_PROPERTY_TYPE, code: "A".repeat(101) };
  expect(checkPropertyType(long).code).toMatch(/at most 100/);
  expect(checkPropertyType(long, false)).not.toHaveProperty("code");
  expect(checkPropertyType({ ...long, label: "a".repeat(129) }).label).toMatch(
    /at most 128/,
  );
  // Only objects have generated codes.
  const named = { ...EMPTY_ENTITY_TYPE, code: "X" };
  expect(checkEntityType("OBJECT", named)).toHaveProperty(
    "generatedCodePrefix",
  );
  expect(checkEntityType("DATASET", named)).toEqual({});
});

it("drops settings that belong to another data type", () => {
  const cleaned = cleanPropertyType({
    ...EMPTY_PROPERTY_TYPE,
    code: " abc ",
    dataType: "BOOLEAN",
    multiValue: true,
    vocabularyCode: "COLORS",
    objectTypeCode: "XRD",
    schema: "<a/>",
    widget: "Spreadsheet",
  });
  expect(findChanges(EMPTY_PROPERTY_TYPE, cleaned)).toEqual({
    code: "ABC",
    dataType: "BOOLEAN",
  });
});

it("keeps what is fixed, and a widget that only others know", () => {
  const stored = {
    ...EMPTY_PROPERTY_TYPE,
    code: "OLD",
    dataType: "MULTILINE_VARCHAR" as const,
    multiValue: true,
    objectTypeCode: "XRD",
    widget: "Other program",
  };
  expect(cleanPropertyType(stored, stored)).toEqual(stored);
  expect(
    cleanPropertyType({ ...stored, dataType: "VARCHAR" }, stored).widget,
  ).toBe("");
});

it("accepts only complete new settings, and never a new code", () => {
  expect(parsePropertyType(EMPTY_PROPERTY_TYPE)).toEqual(EMPTY_PROPERTY_TYPE);
  expect(parsePropertyType({ code: "A" })).toBeNull();
  expect(
    parsePropertyType({ ...EMPTY_PROPERTY_TYPE, dataType: "SAMPLE" }),
  ).toBeNull();
  const settings = EMPTY_ENTITY_TYPE;
  expect(parseNewEntityType({ settings, copyOf: "A" })).toEqual({
    settings,
    copyOf: "A",
  });
  expect(parseNewEntityType({ settings, copyOf: 1 })).toBeNull();
  expect(parseNewEntityType({ settings: { ...settings, more: 1 } })).toBeNull();
  expect(parsePropertyTypeChanges({ label: "New" })).toEqual({ label: "New" });
  expect(parsePropertyTypeChanges({ code: "B" })).toBeNull();
  expect(parsePropertyTypeChanges({ label: null })).toBeNull();
});

it("keeps created and changed types in the mock data", async () => {
  createEntityTypeMock("OBJECT", {
    ...EMPTY_ENTITY_TYPE,
    code: "MOCK_TEST",
    generatedCodePrefix: "MT",
  });
  createPropertyTypeMock({
    ...EMPTY_PROPERTY_TYPE,
    code: "MOCK_LENGTH",
    label: "Length",
    description: "How long",
    dataType: "INTEGER",
  });
  expect(getPropertyTypeMock("MOCK_LENGTH")?.usedIn).toEqual([]);

  const field = {
    code: "MOCK_LENGTH",
    section: "",
    mandatory: false,
    showInEditView: true,
    unique: false,
    pattern: "",
    patternType: "NONE" as const,
  };
  const save = (base: (typeof field)[], fields: (typeof field)[]) =>
    saveTypeFieldsMock("OBJECT", "MOCK_TEST", {
      base,
      fields,
      answers: NO_ANSWERS,
    });
  expect(await save([], [field])).toEqual({ ok: true });
  expect(deletePropertyTypeMock("MOCK_LENGTH").ok).toBe(false);

  // The change reaches the types that have it.
  changePropertyTypeMock("MOCK_LENGTH", { dataType: "REAL" });
  expect(getEntityTypeMock("OBJECT", "MOCK_TEST")).toMatchObject({
    generatedCodePrefix: "MT",
    assignments: [{ propertyType: { dataType: "REAL", label: "Length" } }],
  });

  expect(deleteEntityTypeMock("OBJECT", "MOCK_TEST").ok).toBe(true);
  expect(getEntityTypeMock("OBJECT", "MOCK_TEST")).toBeNull();
  expect(getPropertyTypeMock("MOCK_LENGTH")?.usedIn).toEqual([]);
  expect(deletePropertyTypeMock("MOCK_LENGTH").ok).toBe(true);
  expect(getPropertyTypeMock("MOCK_LENGTH")).toBeNull();
});

it("copies a mock type, and keeps one that property types belong to", () => {
  const settings = {
    ...EMPTY_ENTITY_TYPE,
    code: "MOCK_COPY",
    generatedCodePrefix: "MC",
  };
  expect(createEntityTypeMock("OBJECT", settings, "NO_SUCH_TYPE").ok).toBe(
    false,
  );
  expect(createEntityTypeMock("OBJECT", settings, "XRD").ok).toBe(true);
  expect(getEntityTypeMock("OBJECT", "MOCK_COPY")?.assignments).toEqual(
    getEntityTypeMock("OBJECT", "XRD")?.assignments,
  );

  const link = {
    ...EMPTY_PROPERTY_TYPE,
    code: "MOCK_LINK",
    label: "Link",
    description: "Link",
    dataType: "OBJECT" as const,
    objectTypeCode: "MOCK_COPY",
  };
  createPropertyTypeMock(link);
  expect(
    getEntityTypeMock("OBJECT", "MOCK_COPY")?.limitedPropertyTypes,
  ).toEqual(["MOCK_LINK"]);
  expect(deleteEntityTypeMock("OBJECT", "MOCK_COPY").ok).toBe(false);
  deletePropertyTypeMock("MOCK_LINK");
  expect(deleteEntityTypeMock("OBJECT", "MOCK_COPY").ok).toBe(true);
});
