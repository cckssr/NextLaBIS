import { expect, it } from "vitest";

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
  parseEntityType,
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
  expect(getNextDataTypes("INTEGER")).toContain("REAL");
  expect(getNextDataTypes("VARCHAR")).toEqual(["VARCHAR", "MULTILINE_VARCHAR"]);
  expect(getNextDataTypes("REAL")).not.toContain("INTEGER");
  expect(getNextDataTypes("ARRAY_REAL")).toEqual(["ARRAY_REAL"]);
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

it("accepts only complete new settings, and never a new code", () => {
  expect(parsePropertyType(EMPTY_PROPERTY_TYPE)).toEqual(EMPTY_PROPERTY_TYPE);
  expect(parsePropertyType({ code: "A" })).toBeNull();
  expect(
    parsePropertyType({ ...EMPTY_PROPERTY_TYPE, dataType: "SAMPLE" }),
  ).toBeNull();
  expect(parseEntityType({ ...EMPTY_ENTITY_TYPE, more: 1 })).toBeNull();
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
