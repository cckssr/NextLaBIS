/** Field cases of the TIMESTAMP data type, for stories. */
import {
  dateTimeEdgeCaseValues,
  dateTimeInvalidValues,
  dateTimeNativeValues,
} from "../mockDateTimeValues";
import { quantumDotType } from "../objectTypes/quantumDot";
import { thermographyType } from "../objectTypes/thermography";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const EXPIRATION = "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE";
const RECORDING = "THERMOGRAPHY.RECORDING_START";
const IMPORTED = "THERMOGRAPHY.IMPORTED_AT";

export const timestampCases = {
  /** An optional, editable timestamp with a value and no description. */
  typical: fieldCase(quantumDotType, EXPIRATION, { object: "QD_B1_001" }),
  /** The same property on an object that has no value. */
  empty: fieldCase(quantumDotType, EXPIRATION, { object: "QD_B2_001" }),
  /** A mandatory timestamp with a description and a +01:00 value. */
  mandatory: fieldCase(thermographyType, RECORDING, {
    object: "QD_ST_IRT_001",
  }),
  /** A mandatory timestamp before the first input. */
  mandatoryMissing: fieldCase(thermographyType, RECORDING, { raw: undefined }),
  /** A mandatory timestamp with a very long label. */
  longLabel: fieldCase(thermographyType, "THERMOGRAPHY.STEADY_STATE_AT", {
    object: "QD_ST_IRT_001",
  }),
  /** A managed property with a value: locked. */
  locked: fieldCase(thermographyType, IMPORTED, { object: "QD_ST_IRT_001" }),
  /** A locked property that has no value yet. */
  lockedEmpty: fieldCase(thermographyType, IMPORTED, {
    object: "QD_ST_IRT_002",
  }),
  /** Seconds that are not zero and a negative offset. */
  secondsAndNegativeOffset: fieldCase(quantumDotType, EXPIRATION, {
    raw: dateTimeEdgeCaseValues[EXPIRATION],
  }),
  /** A stored value that is free text. */
  invalid: fieldCase(quantumDotType, EXPIRATION, {
    raw: dateTimeInvalidValues[EXPIRATION],
  }),
  /** An epoch-ms raw value, which carries no zone. */
  native: fieldCase(quantumDotType, EXPIRATION, {
    raw: dateTimeNativeValues[EXPIRATION],
  }),
} satisfies Record<string, PropertyFieldCase>;
