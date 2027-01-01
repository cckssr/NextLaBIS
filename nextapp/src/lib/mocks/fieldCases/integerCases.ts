/** Field cases of the INTEGER stories. */
import {
  propertyEdgeCaseValues,
  propertyEdgeCaseValuesNative,
  quantumDotValuesNew,
} from "../mockPropertyTypes";
import { magnetometryType } from "../objectTypes/magnetometry";
import { microscopyType } from "../objectTypes/microscopy";
import { quantumDotType } from "../objectTypes/quantumDot";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const SCORE = "QUANTUM_DOT_SAMPLE.QUALITY_SCORE";
const STORAGE = "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE";

export const integerCases = {
  /** Filled optional field with a description. */
  typical: fieldCase(quantumDotType, SCORE, { object: "QD_B1_001" }),
  /** Optional field with a description and no value. */
  unset: fieldCase(quantumDotType, SCORE, { object: "QD_B1_002" }),
  /** Mandatory field without description, negative value. */
  mandatoryNegative: fieldCase(quantumDotType, STORAGE, {
    object: "QD_B1_001",
  }),
  /** Mandatory field of a new object, nothing entered yet. */
  mandatoryUnset: fieldCase(quantumDotType, STORAGE, {
    raw: quantumDotValuesNew[STORAGE],
  }),
  /** Seven digits, grouped in view mode. */
  large: fieldCase(microscopyType, "MICROSCOPY.MAGNIFICATION", {
    object: "QD_MO_TEM_001",
  }),
  /** Stored decimal in an INTEGER property. */
  invalidDecimal: fieldCase(quantumDotType, SCORE, { invalid: true }),
  /** Stored value with the unit inside. */
  invalidUnit: fieldCase(quantumDotType, STORAGE, { invalid: true }),
  /** Computed by openBIS, so locked, with a value. */
  locked: fieldCase(magnetometryType, "MAGNETOMETRY.DATA_POINTS", {
    object: "QD_EC_SQUID_001",
  }),
  /** Locked field without a value. */
  lockedUnset: fieldCase(magnetometryType, "MAGNETOMETRY.DATA_POINTS", {
    object: "QD_EC_SQUID_002",
  }),
  /** Label longer than the field is wide, mandatory. */
  longLabel: fieldCase(magnetometryType, "MAGNETOMETRY.TRAINING_CYCLES", {
    object: "QD_EC_SQUID_001",
  }),
  /** Value sent as a JSON number instead of a string. */
  nativeNumber: fieldCase(quantumDotType, SCORE, {
    raw: propertyEdgeCaseValuesNative[SCORE],
  }),
  /** Java long beyond 2^53. */
  beyondSafeInteger: fieldCase(quantumDotType, SCORE, {
    raw: propertyEdgeCaseValues[SCORE],
  }),
} satisfies Record<string, PropertyFieldCase>;
