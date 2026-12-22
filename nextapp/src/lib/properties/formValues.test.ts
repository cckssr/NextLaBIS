import { describe, expect, it } from "vitest";

import {
  objectDetailAssignments as assignments,
  objectDetailInvalidMock,
  objectDetailMock,
} from "../mocks/mockObjectDetail";
import {
  codeFromFieldKey,
  findMissingMandatory,
  isSamePropertyValue,
  propertyFieldKey as key,
  toFormState,
  toPropertyPatch,
  type PropertyFormState,
} from "./formValues";
import type { PropertyDataType, RawPropertyValue } from "./model";

/** What the form does when the user sets a value. */
function edit(
  state: PropertyFormState,
  code: string,
  value: unknown,
): PropertyFormState {
  const invalid = { ...state.invalid };
  delete invalid[key(code)];
  return { values: { ...state.values, [key(code)]: value }, invalid };
}

describe("propertyFieldKey", () => {
  it.each(["SAMPLE_NAME", "TEM.OPERATOR", "a-b.c_d.E", "constructor"])(
    "encodes %s reversibly and without dots",
    (code) => {
      expect(key(code)).not.toContain(".");
      expect(key(code)).not.toBe(code);
      expect(codeFromFieldKey(key(code))).toBe(code);
    },
  );

  it("keeps codes apart that differ only in the separator", () => {
    expect(new Set(["A.B", "A_B", "A-B"].map(key)).size).toBe(3);
  });
});

describe("toFormState", () => {
  it("parses raw values into typed values", () => {
    const { values, invalid } = toFormState(
      assignments,
      objectDetailMock.properties,
    );
    expect(values[key("PARTICLE_SIZE_NM")]).toBe(4.2);
    expect(values[key("IS_VALIDATED")]).toBe(true);
    expect(values[key("TEM.OPERATOR")]).toBe("A. Example");
    expect(invalid).toEqual({});
  });

  it("holds null for unset properties", () => {
    const { values } = toFormState(assignments, { SAMPLE_NAME: "" });
    expect(values[key("SAMPLE_NAME")]).toBeNull();
    expect(values[key("QUALITY_SCORE")]).toBeNull();
  });

  it("keeps invalid stored values with their error", () => {
    const { values, invalid } = toFormState(
      assignments,
      objectDetailInvalidMock.properties,
    );
    expect(values[key("PHOTOLUMINESCENCE_QY")]).toBeNull();
    expect(invalid[key("PHOTOLUMINESCENCE_QY")].text).toBe("0,87");
    expect(invalid[key("PHOTOLUMINESCENCE_QY")].error).not.toBe("");
  });

  it("leaves out properties without a codec", () => {
    const { values, invalid } = toFormState(
      assignments,
      objectDetailMock.properties,
    );
    for (const code of ["SHELL_MATERIALS", "SYNONYMS"]) {
      expect(values).not.toHaveProperty([key(code)]);
      expect(invalid).not.toHaveProperty([key(code)]);
    }
  });
});

describe("toPropertyPatch", () => {
  const initial = toFormState(assignments, objectDetailMock.properties);
  const initialInvalid = toFormState(
    assignments,
    objectDetailInvalidMock.properties,
  );

  it("is empty when nothing changed, also with invalid stored values", () => {
    expect(toPropertyPatch(assignments, initial, initial)).toEqual({});
    expect(
      toPropertyPatch(assignments, initialInvalid, initialInvalid),
    ).toEqual({});
  });

  it("holds only the changed properties, by code", () => {
    const current = edit(
      edit(initial, "TEM.OPERATOR", "B. Example"),
      "QUALITY_SCORE",
      95,
    );
    expect(toPropertyPatch(assignments, initial, current)).toEqual({
      "TEM.OPERATOR": "B. Example",
      QUALITY_SCORE: "95",
    });
  });

  it("is empty again when a change is undone", () => {
    const current = edit(
      edit(initial, "QUALITY_SCORE", 95),
      "QUALITY_SCORE",
      92,
    );
    expect(toPropertyPatch(assignments, initial, current)).toEqual({});
  });

  it("unsets a cleared property with null", () => {
    const current = edit(initial, "STORAGE_SOLVENT", null);
    expect(toPropertyPatch(assignments, initial, current)).toEqual({
      STORAGE_SOLVENT: null,
    });
  });

  it("writes an invalid stored value only once it is replaced or cleared", () => {
    const replaced = edit(initialInvalid, "PHOTOLUMINESCENCE_QY", 0.87);
    expect(toPropertyPatch(assignments, initialInvalid, replaced)).toEqual({
      PHOTOLUMINESCENCE_QY: "0.87",
    });
    const cleared = edit(initialInvalid, "IS_VALIDATED", null);
    expect(toPropertyPatch(assignments, initialInvalid, cleared)).toEqual({
      IS_VALIDATED: null,
    });
  });

  it.each([
    ["BAND_GAP_EV", 3],
    ["SHELL_MATERIALS", "CDSE"],
    ["SPECTRUM_TABLE", "<a/>"],
    ["LEGACY_MATERIAL", { code: "A", typeCode: "B" }],
  ])("never writes the locked property %s", (code, value) => {
    const current = edit(initial, code, value);
    expect(toPropertyPatch(assignments, initial, current)).toEqual({});
  });
});

describe("isSamePropertyValue", () => {
  const same = (
    dataType: PropertyDataType,
    a: RawPropertyValue | undefined,
    b: RawPropertyValue | undefined,
    multiValue = false,
  ) =>
    isSamePropertyValue({ code: "X", label: "X", dataType, multiValue }, a, b);

  it("treats the string and the native form as equal", () => {
    expect(same("INTEGER", "42", 42)).toBe(true);
    expect(same("REAL", "1.50", 1.5)).toBe(true);
    expect(same("BOOLEAN", "true", true)).toBe(true);
    expect(same("ARRAY_REAL", ["412.5"], [412.5])).toBe(true);
  });

  it("treats all unset forms as equal", () => {
    expect(same("VARCHAR", undefined, "")).toBe(true);
    expect(same("VARCHAR", null, [])).toBe(true);
    expect(same("INTEGER", null, 0)).toBe(false);
  });

  it("does not confuse the text null with an unset value", () => {
    expect(same("VARCHAR", "null", null)).toBe(false);
  });

  it("compares timestamps by instant", () => {
    const berlin = "2026-09-30 00:00:00 +0200";
    expect(same("TIMESTAMP", berlin, "2026-09-29 22:00:00 +0000")).toBe(true);
    expect(same("TIMESTAMP", berlin, 1790719200000)).toBe(true);
    expect(same("TIMESTAMP", berlin, "2026-09-30 00:00:00 +0000")).toBe(false);
  });

  it("tells integers beyond 2^53 apart", () => {
    expect(same("INTEGER", "9007199254740993", "9007199254740992")).toBe(false);
    expect(same("INTEGER", "9007199254740993", "9007199254740993")).toBe(true);
  });

  it("compares invalid values and lists by their text", () => {
    expect(same("REAL", "0,87", "0,87")).toBe(true);
    expect(same("REAL", "0,87", "0.87")).toBe(false);
    expect(same("CONTROLLEDVOCABULARY", ["A", "B"], ["B", "A"], true)).toBe(
      false,
    );
  });

  it("keeps whitespace and case differences in text", () => {
    expect(same("VARCHAR", "a", "a ")).toBe(false);
    expect(same("VARCHAR", "a", "A")).toBe(false);
  });
});

describe("findMissingMandatory", () => {
  const missing = (state: PropertyFormState) =>
    findMissingMandatory(assignments, state).map(codeFromFieldKey);

  it("lists every mandatory property of a new object", () => {
    expect(missing(toFormState(assignments, {}))).toEqual([
      "SAMPLE_NAME",
      "BATCH_NUMBER",
      "CORE_MATERIAL",
      "STORAGE_TEMPERATURE",
    ]);
  });

  it("accepts an invalid stored value until it is cleared", () => {
    const state = toFormState(assignments, objectDetailInvalidMock.properties);
    expect(missing(state)).toEqual([]);
    expect(missing(edit(state, "STORAGE_TEMPERATURE", null))).toEqual([
      "STORAGE_TEMPERATURE",
    ]);
  });

  it("ignores properties the user cannot edit", () => {
    const computed = assignments
      .filter((a) => a.propertyType.code === "BAND_GAP_EV")
      .map((a) => ({ ...a, mandatory: true }));
    expect(findMissingMandatory(computed, toFormState(computed, {}))).toEqual(
      [],
    );
  });
});
