import {
  jsonFormattedValue,
  jsonInvalidValue,
  jsonLongFormattedValue,
  jsonLongValue,
  jsonNativeListValue,
  jsonPrecisionValue,
} from "../mockJsonValues";
import { quantumDotValuesNew } from "../mockPropertyTypes";
import { opticalSpectroscopyType } from "../objectTypes/opticalSpectroscopy";
import { quantumDotType } from "../objectTypes/quantumDot";
import { xrayDiffractionType } from "../objectTypes/xrayDiffraction";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

export const jsonCases = {
  /** Optional, a minified value. */
  typical: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    { object: "QD_B1_001" },
  ),
  /** Optional and unset. */
  empty: fieldCase(quantumDotType, "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS", {
    raw: quantumDotValuesNew["QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS"],
  }),
  /** A long document. */
  longDocument: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    {
      raw: jsonLongValue,
    },
  ),
  /** A long document, already indented. */
  longFormattedDocument: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    { raw: jsonLongFormattedValue },
  ),
  /** Already formatted. */
  formatted: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    { raw: jsonFormattedValue },
  ),
  /** Numbers `JSON.parse` would change. */
  preciseNumbers: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    { raw: jsonPrecisionValue },
  ),
  /** Stored text that is not JSON. */
  invalid: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    { raw: jsonInvalidValue },
  ),
  /** A native list instead of a string. */
  nativeList: fieldCase(
    quantumDotType,
    "QUANTUM_DOT_SAMPLE.MEASUREMENT_SETTINGS",
    { raw: jsonNativeListValue },
  ),
  /** Mandatory, filled with one long line, long label. */
  mandatory: fieldCase(xrayDiffractionType, "XRD.REFINEMENT_PARAMETERS", {
    object: "QD_MO_XRD_001",
  }),
  /** Mandatory and unset. */
  mandatoryEmpty: fieldCase(xrayDiffractionType, "XRD.REFINEMENT_PARAMETERS", {
    raw: undefined,
  }),
  /** Mandatory and managed by openBIS, so locked. */
  locked: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS",
    { object: "QD_OP_FL_001" },
  ),
  /** Locked and unset. */
  lockedEmpty: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.CONTROL_SETTINGS",
    { raw: undefined },
  ),
} satisfies Record<string, PropertyFieldCase>;
