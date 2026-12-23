/** Field cases of the BOOLEAN stories. */
import {
  propertyEdgeCaseValuesNative,
  quantumDotValuesNew,
} from "../mockPropertyTypes";
import { propertyValueCases } from "../propertyValueCases";
import { electricalCharacterizationType } from "../objectTypes/electricalCharacterization";
import { quantumDotType } from "../objectTypes/quantumDot";
import { tensileTestType } from "../objectTypes/tensileTest";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const VALIDATED = "QUANTUM_DOT_SAMPLE.IS_VALIDATED";
const STANDARD = "TENSILE_TEST.STANDARD_APPLIED";
const COMPLIANCE = "ELECTRICAL_CHARACTERIZATION.COMPLIANCE_REACHED";

export const booleanCases = {
  /** Stored `true`, optional, with a description. */
  yes: fieldCase(quantumDotType, VALIDATED, { object: "QD_B1_001" }),
  /** Stored `false`, which is a value and not unset. */
  no: fieldCase(quantumDotType, VALIDATED, { object: "QD_B1_002" }),
  /** New object, nothing chosen yet. */
  unset: fieldCase(quantumDotType, VALIDATED, {
    raw: quantumDotValuesNew[VALIDATED],
  }),
  /** Mandatory field with a value. */
  mandatory: fieldCase(tensileTestType, STANDARD, { object: "QD_ST_TT_001" }),
  /** Mandatory field without a value (`propertyValueCases`: absent). */
  mandatoryUnset: fieldCase(tensileTestType, STANDARD, {
    raw: propertyValueCases.BOOLEAN[0].raw,
  }),
  /** Stored "yes", which is not a boolean. */
  invalid: fieldCase(quantumDotType, VALIDATED, { invalid: true }),
  /** Computed by openBIS, so locked, with a value. */
  locked: fieldCase(electricalCharacterizationType, COMPLIANCE, {
    object: "QD_EC_TRANSISTOR_001",
  }),
  /** Locked field without a value. */
  lockedUnset: fieldCase(electricalCharacterizationType, COMPLIANCE, {
    object: "QD_EC_CAPACITANCE",
  }),
  /** Label longer than the field is wide, mandatory. */
  longLabel: fieldCase(
    electricalCharacterizationType,
    "ELECTRICAL_CHARACTERIZATION.CONTACTS_OHMIC",
    { object: "QD_EC_TRANSISTOR_001" },
  ),
  /** Value sent as a JSON boolean instead of a string. */
  nativeBoolean: fieldCase(quantumDotType, VALIDATED, {
    raw: propertyEdgeCaseValuesNative[VALIDATED],
  }),
} satisfies Record<string, PropertyFieldCase>;
