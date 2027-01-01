/**
 * Field cases for the stories of the shared field frame, which works with any
 * data type.
 */
import { propertyEdgeCaseValues } from "../mockPropertyTypes";
import { quantumDotType } from "../objectTypes/quantumDot";
import { tensileTestType } from "../objectTypes/tensileTest";
import { thermographyType } from "../objectTypes/thermography";
import { dateCases } from "./dateCases";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";
import { timestampCases } from "./timestampCases";

const EMISSION = "QUANTUM_DOT_SAMPLE.EMISSION_WAVELENGTH_NM";
const NAME = "QUANTUM_DOT_SAMPLE.SAMPLE_NAME";
const FRAME_RATE = "THERMOGRAPHY.FRAME_RATE_HZ";
const CROSS_SECTION = "TENSILE_TEST.CROSS_SECTION_MM2";

export const shellCases = {
  /** An optional number with a description and a value. */
  typical: fieldCase(quantumDotType, EMISSION, { object: "QD_B1_001" }),
  /** The same property on an object that has no value. */
  empty: fieldCase(quantumDotType, EMISSION, { object: "QD_B2_001" }),
  /** A mandatory number with a value. */
  mandatory: fieldCase(thermographyType, FRAME_RATE, {
    object: "QD_ST_IRT_001",
  }),
  /** A mandatory number before the first input. */
  mandatoryMissing: fieldCase(thermographyType, FRAME_RATE, { raw: undefined }),
  /** A number with a decimal comma, which openBIS does not store. */
  invalid: fieldCase(thermographyType, "THERMOGRAPHY.EMISSIVITY", {
    invalid: true,
  }),
  /** A computed, mandatory property with a value: locked. */
  locked: fieldCase(tensileTestType, CROSS_SECTION, {
    object: "QD_ST_TT_001",
  }),
  /** A locked property that has no value yet. */
  lockedEmpty: fieldCase(tensileTestType, CROSS_SECTION, {
    object: "QD_ST_TT_002",
  }),
  /** A very long label. */
  longLabel: dateCases.longLabel,
  /** A long value without spaces. */
  longValue: fieldCase(quantumDotType, NAME, {
    raw: propertyEdgeCaseValues[NAME],
  }),
  /** A number that view mode formats differently from the stored value. */
  formattedNumber: fieldCase(
    thermographyType,
    "THERMOGRAPHY.INTEGRATION_TIME_US",
    { object: "QD_ST_IRT_001" },
  ),
} satisfies Record<string, PropertyFieldCase>;

/** Fields of several data types and states, side by side. */
export const shellGridCases: PropertyFieldCase[] = [
  fieldCase(quantumDotType, NAME, { object: "QD_B1_001" }),
  shellCases.mandatory,
  shellCases.locked,
  dateCases.typical,
  timestampCases.typical,
  fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.CARRIER_MOBILITY", {
    object: "QD_B2_001",
  }),
];
