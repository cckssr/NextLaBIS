/** Field cases of the DATE data type, for stories. */
import {
  dateTimeEdgeCaseValues,
  dateTimeInvalidValues,
  dateTimeNativeValues,
} from "../mockDateTimeValues";
import { quantumDotType } from "../objectTypes/quantumDot";
import { tensileTestType } from "../objectTypes/tensileTest";
import { thermalAnalysisType } from "../objectTypes/thermalAnalysis";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const SYNTHESIS = "QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE";
const MEASUREMENT = "THERMAL_ANALYSIS.MEASUREMENT_DATE";
const REPORT_DUE = "TENSILE_TEST.REPORT_DUE_DATE";

export const dateCases = {
  /** An optional, editable date with a value and no description. */
  typical: fieldCase(quantumDotType, SYNTHESIS, { object: "QD_B1_001" }),
  /** The same property on an object that has no value. */
  empty: fieldCase(quantumDotType, SYNTHESIS, { object: "QD_B2_001" }),
  /** A mandatory date with a description and a value. */
  mandatory: fieldCase(thermalAnalysisType, MEASUREMENT, {
    object: "QD_TA_DSC_001",
  }),
  /** A mandatory date before the first input. */
  mandatoryMissing: fieldCase(thermalAnalysisType, MEASUREMENT, {
    raw: undefined,
  }),
  /** A mandatory date with a very long label and a bilingual description. */
  longLabel: fieldCase(tensileTestType, "TENSILE_TEST.CONDITIONING_START", {
    object: "QD_ST_TT_001",
  }),
  /** A computed (dynamic) property with a value: locked. */
  locked: fieldCase(tensileTestType, REPORT_DUE, { object: "QD_ST_TT_001" }),
  /** A locked property that has no value yet. */
  lockedEmpty: fieldCase(tensileTestType, REPORT_DUE, {
    object: "QD_ST_TT_002",
  }),
  /** A stored value that is not a calendar day. */
  invalid: fieldCase(quantumDotType, SYNTHESIS, {
    raw: dateTimeInvalidValues[SYNTHESIS],
  }),
  /** 29 February of a leap year. */
  leapDay: fieldCase(quantumDotType, SYNTHESIS, {
    raw: dateTimeEdgeCaseValues[SYNTHESIS],
  }),
  /** An epoch-ms raw value, as a typed getter returns it. */
  native: fieldCase(quantumDotType, SYNTHESIS, {
    raw: dateTimeNativeValues[SYNTHESIS],
  }),
} satisfies Record<string, PropertyFieldCase>;
