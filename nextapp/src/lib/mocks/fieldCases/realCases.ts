/** Field cases of the REAL stories. */
import {
  propertyEdgeCaseValues,
  propertyEdgeCaseValuesNative,
} from "../mockPropertyTypes";
import { propertyValueCases } from "../propertyValueCases";
import { electricalCharacterizationType } from "../objectTypes/electricalCharacterization";
import { magnetometryType } from "../objectTypes/magnetometry";
import { quantumDotType } from "../objectTypes/quantumDot";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const WAVELENGTH = "QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM";
const SIZE = "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM";
const MOBILITY = "QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY";
const YIELD = "QUANTUM_DOT_SAMPLE.PHOTOLUMINESCENCE_QY";
const MASS = "MAGNETOMETRY.SPECIMEN_MASS_MG";
const FET_MOBILITY = "ELECTRICAL_CHARACTERIZATION.MOBILITY";

export const realCases = {
  /** Filled optional field with a description. */
  typical: fieldCase(quantumDotType, WAVELENGTH, { object: "QD_B1_001" }),
  /** Optional field with a description and no value. */
  unset: fieldCase(quantumDotType, WAVELENGTH, { object: "QD_B1_002" }),
  /** Mandatory field with a value. */
  mandatory: fieldCase(magnetometryType, MASS, { object: "QD_EC_SQUID_001" }),
  /** Mandatory field without a value (`propertyValueCases`: absent). */
  mandatoryUnset: fieldCase(magnetometryType, MASS, {
    raw: propertyValueCases.REAL[0].raw,
  }),
  /** Very small value, shown as a power of ten. */
  tiny: fieldCase(quantumDotType, SIZE, { raw: propertyEdgeCaseValues[SIZE] }),
  /** Very large value, field without description. */
  huge: fieldCase(quantumDotType, MOBILITY, {
    raw: propertyEdgeCaseValues[MOBILITY],
  }),
  /** Field without description and value. */
  noDescriptionUnset: fieldCase(quantumDotType, MOBILITY, {
    object: "QD_B1_002",
  }),
  /** Seven digits and a decimal, grouped in view mode. */
  grouped: fieldCase(
    electricalCharacterizationType,
    "ELECTRICAL_CHARACTERIZATION.OFF_RESISTANCE",
    { object: "QD_EC_TRANSISTOR_001" },
  ),
  /** Stored "0,87": comma instead of the decimal point. */
  invalidComma: fieldCase(quantumDotType, YIELD, { invalid: true }),
  /** Stored "n/a": text in a number property. */
  invalidText: fieldCase(quantumDotType, WAVELENGTH, { invalid: true }),
  /** Computed by openBIS, so locked, with a value. */
  locked: fieldCase(electricalCharacterizationType, FET_MOBILITY, {
    object: "QD_EC_TRANSISTOR_001",
  }),
  /** Locked field without a value. */
  lockedUnset: fieldCase(electricalCharacterizationType, FET_MOBILITY, {
    object: "QD_EC_IVD_001",
  }),
  /** Label longer than the field is wide, mandatory. */
  longLabel: fieldCase(magnetometryType, "MAGNETOMETRY.COOLING_FIELD_MT", {
    object: "QD_EC_SQUID_001",
  }),
  /** Value sent as a JSON number instead of a string. */
  nativeNumber: fieldCase(quantumDotType, MOBILITY, {
    raw: propertyEdgeCaseValuesNative[MOBILITY],
  }),
} satisfies Record<string, PropertyFieldCase>;
