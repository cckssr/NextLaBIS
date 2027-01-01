import {
  propertyInvalidValues,
  quantumDotValuesNew,
  quantumDotValuesPartial,
} from "../mockPropertyTypes";
import {
  vocabularyInvalidNativeValues,
  vocabularyUnnormalizedValues,
  vocabularyUnofficialValues,
} from "../mockVocabularies";
import { microscopyType } from "../objectTypes/microscopy";
import { quantumDotType } from "../objectTypes/quantumDot";
import { xrayDiffractionType } from "../objectTypes/xrayDiffraction";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

export const vocabularyCases = {
  /** Mandatory, filled, with description. */
  typical: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.CORE_MATERIAL", {
    object: "QD_B1_001",
  }),
  /** Optional, filled, without description. */
  optional: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT", {
    object: "QD_B1_001",
  }),
  /** Optional and unset. */
  empty: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT", {
    raw: quantumDotValuesNew["QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT"],
  }),
  /** Mandatory and unset. */
  mandatoryEmpty: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.CORE_MATERIAL",
    { raw: quantumDotValuesNew["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"] },
  ),
  /** The value of a partly filled object, with a long term code. */
  partlyFilled: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT",
    { raw: quantumDotValuesPartial["QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT"] },
  ),
  /** An unofficial term is stored. */
  unofficialTerm: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.CORE_MATERIAL",
    { raw: vocabularyUnofficialValues["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"] },
  ),
  /** A stored code that is no term. */
  unknownTerm: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.CORE_MATERIAL", {
    raw: propertyInvalidValues["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"],
  }),
  /** A number instead of a term code. */
  nativeValue: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.CORE_MATERIAL", {
    raw: vocabularyInvalidNativeValues["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"],
  }),
  /** A code in another case with spaces. */
  unnormalizedCode: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.CORE_MATERIAL",
    { raw: vocabularyUnnormalizedValues["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"] },
  ),
  /** Twenty terms, for searching. */
  manyTerms: fieldCase(microscopyType, "MICROSCOPY.EDX_ELEMENT", {
    object: "QD_MO_SEM_001",
  }),
  /** Terms with descriptions, one of them filled. */
  describedTerms: fieldCase(microscopyType, "MICROSCOPY.CORRELATED_METHOD", {
    object: "QD_MO_TEM_001",
  }),
  /** Terms with descriptions, unset. */
  describedTermsEmpty: fieldCase(
    microscopyType,
    "MICROSCOPY.CORRELATED_METHOD",
    { object: "QD_MO_SEM_001" },
  ),
  /** A stored term with a very long label. */
  longTermLabel: fieldCase(microscopyType, "MICROSCOPY.SPECIMEN", {
    object: "QD_MO_TEM_001",
  }),
  /** A long property label, mandatory. */
  longLabel: fieldCase(xrayDiffractionType, "XRD.SAMPLE_HOLDER", {
    object: "QD_MO_XRD_001",
  }),
  /** Computed by openBIS, so locked. */
  locked: fieldCase(microscopyType, "MICROSCOPY.MAIN_ELEMENT", {
    object: "QD_MO_TEM_001",
  }),
  /** Locked and unset. */
  lockedEmpty: fieldCase(microscopyType, "MICROSCOPY.MAIN_ELEMENT", {
    object: "QD_MO_SEM_001",
  }),
} satisfies Record<string, PropertyFieldCase>;
