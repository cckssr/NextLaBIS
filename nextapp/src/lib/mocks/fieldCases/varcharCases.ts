/** Field cases of the VARCHAR stories. */
import {
  propertyEdgeCaseValues,
  propertyEdgeCaseValuesNative,
  propertyInvalidValues,
} from "../mockPropertyTypes";
import { quantumDotType } from "../objectTypes/quantumDot";
import { referenceSampleType } from "../objectTypes/referenceSample";
import { scintillationType } from "../objectTypes/scintillation";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const SAMPLE_NAME = "QUANTUM_DOT_SAMPLE.SAMPLE_NAME";
const BATCH_NUMBER = "QUANTUM_DOT_SAMPLE.BATCH_NUMBER";

export const varcharCases = {
  /** Optional, with a description and a short value. */
  typical: fieldCase(scintillationType, "SCINTILLATION.BARCODE", {
    object: "QD_PL_SCINT_001",
  }),
  /** The same property on an object where it is unset. */
  empty: fieldCase(scintillationType, "SCINTILLATION.BARCODE", {
    object: "QD_PL_SCINT_002",
  }),
  /** Mandatory, filled. */
  mandatory: fieldCase(referenceSampleType, "REFERENCE_SAMPLE.LOT_NUMBER", {
    object: "QD_REF_CdSe",
  }),
  /** Mandatory, not filled yet (a new object). */
  mandatoryEmpty: fieldCase(
    referenceSampleType,
    "REFERENCE_SAMPLE.LOT_NUMBER",
    { raw: undefined },
  ),
  /** A label that needs more than one line. */
  longLabel: fieldCase(scintillationType, "SCINTILLATION.SUBSTRATE", {
    object: "QD_PL_SCINT_001",
  }),
  /** A long value without spaces. */
  longValue: fieldCase(quantumDotType, SAMPLE_NAME, {
    raw: propertyEdgeCaseValues[SAMPLE_NAME],
  }),
  /** Umlauts, CJK and symbols. */
  unicode: fieldCase(quantumDotType, BATCH_NUMBER, {
    raw: propertyEdgeCaseValues[BATCH_NUMBER],
  }),
  /** A stored list in a single-value property. */
  invalid: fieldCase(quantumDotType, SAMPLE_NAME, {
    raw: propertyInvalidValues[SAMPLE_NAME],
  }),
  /** A value sent as a JSON number. */
  native: fieldCase(quantumDotType, BATCH_NUMBER, {
    raw: propertyEdgeCaseValuesNative[BATCH_NUMBER],
  }),
  /** Computed by openBIS (dynamic property), so locked. */
  locked: fieldCase(referenceSampleType, "REFERENCE_SAMPLE.INVENTORY_ID", {
    object: "QD_REF_CdSe",
  }),
  /** Locked and without a value. */
  lockedEmpty: fieldCase(referenceSampleType, "REFERENCE_SAMPLE.INVENTORY_ID", {
    object: "QD_REF_Blank",
  }),
} satisfies Record<string, PropertyFieldCase>;
