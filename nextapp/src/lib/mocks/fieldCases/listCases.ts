import { electricalCharacterizationType } from "../objectTypes/electricalCharacterization";
import { magnetometryType } from "../objectTypes/magnetometry";
import { microscopyType } from "../objectTypes/microscopy";
import { opticalSpectroscopyType } from "../objectTypes/opticalSpectroscopy";
import { scintillationType } from "../objectTypes/scintillation";
import { xrayDiffractionType } from "../objectTypes/xrayDiffraction";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

/** `ARRAY_*` and multi-value properties. */
export const listCases = {
  /** The numbers of an array. */
  numbers: fieldCase(magnetometryType, "MAGNETOMETRY.FIELD_POINTS_T", {
    object: "QD_EC_SQUID_001",
  }),
  /** Unset. */
  empty: fieldCase(magnetometryType, "MAGNETOMETRY.FIELD_POINTS_T", {
    object: "QD_EC_SQUID_002",
  }),
  /** More numbers than the field shows. */
  longArray: fieldCase(
    electricalCharacterizationType,
    "ELECTRICAL_CHARACTERIZATION.SWEEP_POINTS",
    { raw: Array.from({ length: 201 }, (_, i) => (i - 100) / 10) },
  ),
  /** An entry that is no number. openBIS accepts NaN in an array. */
  invalidNumber: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS",
    { raw: [576.4, "NaN", 594.8] },
  ),
  /** One text instead of a list. */
  invalidStored: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.PEAK_POSITIONS",
    { invalid: true },
  ),
  /** Whole numbers above 2^53, which arrive as text. */
  largeNumbers: fieldCase(magnetometryType, "MAGNETOMETRY.SCANS_PER_POINT", {
    raw: ["9007199254740993", 5],
  }),
  /** Texts of an array, which can contain commas. */
  texts: fieldCase(scintillationType, "SCINTILLATION.OPERATORS", {
    raw: ["Wilson, Alice", "", "Davis, Prof. Charles (second shift)"],
  }),
  /** Names of people, one per line in the field. */
  operators: fieldCase(scintillationType, "SCINTILLATION.OPERATORS", {
    raw: ["Wilson, Alice", "Davis; Charles"],
  }),
  /** Unset texts. */
  operatorsEmpty: fieldCase(scintillationType, "SCINTILLATION.OPERATORS", {
    raw: undefined,
  }),
  /** Points in time. */
  timestamps: fieldCase(scintillationType, "SCINTILLATION.IRRADIATION_STARTS", {
    object: "QD_PL_SCINT_001",
  }),
  /** Several terms, one of them unofficial. */
  terms: fieldCase(opticalSpectroscopyType, "OPTICAL_SPECTROSCOPY.DETECTORS", {
    object: "QD_OP_FL_001",
  }),
  /** A code that is no term any more. */
  unknownTerm: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.DETECTORS",
    { raw: ["CCD_SI", "PHOTOPLATE"] },
  ),
  /** Several short texts. */
  keywords: fieldCase(microscopyType, "MICROSCOPY.KEYWORDS", {
    object: "QD_MO_TEM_001",
  }),
  /** A text wider than its field. */
  longKeyword: fieldCase(microscopyType, "MICROSCOPY.KEYWORDS", {
    raw: [
      "aggregation",
      "size distribution of the second batch after three months of storage",
    ],
  }),
  /** Several objects. */
  objects: fieldCase(magnetometryType, "MAGNETOMETRY.MEASURED_OBJECTS", {
    object: "QD_EC_SQUID_001",
  }),
  /** No objects yet. */
  objectsEmpty: fieldCase(magnetometryType, "MAGNETOMETRY.MEASURED_OBJECTS", {
    raw: undefined,
  }),
  /** Unset terms. */
  termsEmpty: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.DETECTORS",
    { raw: undefined },
  ),
  /** A text that is no reference. */
  invalidObject: fieldCase(magnetometryType, "MAGNETOMETRY.MEASURED_OBJECTS", {
    invalid: true,
  }),
  /** Several arrays. */
  arrays: fieldCase(xrayDiffractionType, "XRD.OBSERVED_REFLECTIONS_HKL", {
    object: "QD_MO_XRD_001",
  }),
  /** No short texts yet. */
  keywordsEmpty: fieldCase(microscopyType, "MICROSCOPY.KEYWORDS", {
    raw: undefined,
  }),

  /** As many numbers as can be edited. */
  longestEditable: fieldCase(
    electricalCharacterizationType,
    "ELECTRICAL_CHARACTERIZATION.SWEEP_POINTS",
    { raw: Array.from({ length: 1000 }, (_, i) => (i - 500) / 100) },
  ),
} satisfies Record<string, PropertyFieldCase>;
