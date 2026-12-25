/**
 * Objects that `OBJECT` properties of the quantum-dot mocks can reference,
 * and raw `OBJECT` / `MATERIAL` values, including stored values that do
 * not resolve or do not parse.
 *
 * The PRECURSOR property (`mockPropertyTypes.PRECURSOR`) is restricted to
 * `PRECURSOR_SOLUTION`; `quantumDotValues["QUANTUM_DOT_SAMPLE.PRECURSOR"]` points to
 * PRECURSOR_017 by identifier. Phase 1 only: in Phase 2 the options come
 * from an object search.
 */
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type { RawPropertyValues } from "@/lib/properties/model";

export const precursorObjects: ObjectReferenceOption[] = [
  {
    permId: "20260110101500017-7017",
    identifier: "/LAB/QUANTUM_DOTS/PRECURSOR_017",
    code: "PRECURSOR_017",
    objectTypeCode: "PRECURSOR_SOLUTION",
    name: "Cadmium oleate in ODE, 0.2 M",
  },
  {
    permId: "20260110101500018-7018",
    identifier: "/LAB/QUANTUM_DOTS/PRECURSOR_018",
    code: "PRECURSOR_018",
    objectTypeCode: "PRECURSOR_SOLUTION",
    name: "TOP-Se, 1 M",
  },
  {
    permId: "20260111093000019-7019",
    identifier: "/LAB/QUANTUM_DOTS/PRECURSOR_019",
    code: "PRECURSOR_019",
    objectTypeCode: "PRECURSOR_SOLUTION",
    name: "Zinc oleate for ZnS shell growth",
  },
  {
    permId: "20260112140000020-7020",
    identifier: "/LAB/QUANTUM_DOTS/PRECURSOR_020",
    code: "PRECURSOR_020",
    objectTypeCode: "PRECURSOR_SOLUTION",
  },
  {
    permId: "20260115080000021-7021",
    identifier:
      "/LAB/QUANTUM_DOTS_LONG_TERM_STABILITY_STUDY_2026/PRECURSOR_SOLUTION_WITH_A_VERY_LONG_CODE_021",
    code: "PRECURSOR_SOLUTION_WITH_A_VERY_LONG_CODE_021",
    objectTypeCode: "PRECURSOR_SOLUTION",
    name: "Lead oleate in 1-octadecene, degassed at 120 °C for two hours before use",
  },
];

/** Objects of other types: resolvable, but not allowed for PRECURSOR. */
export const otherReferenceObjects: ObjectReferenceOption[] = [
  {
    permId: "20240115093015001-5001",
    identifier: "/SPACE_ONE/QD_CHAR_2024/QD_B1_001",
    code: "QD_B1_001",
    objectTypeCode: "QUANTUM_DOT_SAMPLE",
    name: "CdSe core-shell QD, first synthesis run",
  },
  {
    permId: "20260201120000001-8001",
    identifier: "/LAB/EQUIPMENT/SPECTROMETER_01",
    code: "SPECTROMETER_01",
    objectTypeCode: "INSTRUMENT",
    name: "Fluorescence spectrometer",
  },
];

/** Every object the mocks can resolve. */
export const mockReferenceObjects: ObjectReferenceOption[] = [
  ...precursorObjects,
  ...otherReferenceObjects,
];

/** Valid stored references, in both forms openBIS data contains. */
export const objectReferenceValues: RawPropertyValues = {
  // permId: what the V3 API returns
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "20260110101500018-7018",
};

/** Same object as `quantumDotValues["QUANTUM_DOT_SAMPLE.PRECURSOR"]`, referenced by identifier. */
export const objectReferenceByIdentifier: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "/LAB/QUANTUM_DOTS/PRECURSOR_017",
};

/** Long code, name and identifier for the layout. */
export const objectReferenceLongValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "20260115080000021-7021",
};

/**
 * Stored references that parse but do not resolve: an object that is gone
 * (or not visible to the user), and an object of the wrong type.
 */
export const objectReferenceUnresolvedValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "20250101000000099-9999",
};
export const objectReferenceWrongTypeValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "20240115093015001-5001",
};

/** Stored values that are no object reference at all. */
export const objectReferenceInvalidValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PRECURSOR": "Precursor 17",
};

/** A number instead of a string: invalid, references are always text. */
export const objectReferenceInvalidNativeValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.PRECURSOR": 17,
};

/** Legacy `MATERIAL` values (`CODE (TYPE)`), valid and invalid. */
export const materialReferenceValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL": "CDSE (CHEMICAL)",
};
export const materialReferenceLongValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL":
    "CADMIUM_SELENIDE_NANOCRYSTAL_REFERENCE_STANDARD_BATCH_2019_07 (REFERENCE_CHEMICAL)",
};
export const materialReferenceInvalidValues: RawPropertyValues = {
  "QUANTUM_DOT_SAMPLE.LEGACY_MATERIAL": "CdSe",
};
