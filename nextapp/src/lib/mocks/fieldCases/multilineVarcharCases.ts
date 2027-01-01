/** Field cases of the MULTILINE_VARCHAR stories. */
import {
  multilineCrlfText,
  multilineHtmlText,
  multilineInvalidText,
  multilineLongText,
  multilineNativeText,
} from "../mockMultilineText";
import { quantumDotType } from "../objectTypes/quantumDot";
import { referenceSampleType } from "../objectTypes/referenceSample";
import { scintillationType } from "../objectTypes/scintillation";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const NOTES = "QUANTUM_DOT_SAMPLE.PREPARATION_NOTES";

export const multilineVarcharCases = {
  /** Optional, without a description, a few short lines. */
  typical: fieldCase(quantumDotType, NOTES, { object: "QD_B1_001" }),
  /** Unset. */
  empty: fieldCase(quantumDotType, NOTES, { raw: undefined }),
  /** Mandatory, filled, with a description. */
  mandatory: fieldCase(scintillationType, "SCINTILLATION.FILM_PREPARATION", {
    object: "QD_PL_SCINT_001",
  }),
  /** Mandatory, not filled yet (a new object). */
  mandatoryEmpty: fieldCase(
    scintillationType,
    "SCINTILLATION.FILM_PREPARATION",
    { raw: undefined },
  ),
  /** A label that needs more than one line. */
  longLabel: fieldCase(
    referenceSampleType,
    "REFERENCE_SAMPLE.HANDLING_DEVIATIONS",
    { object: "QD_REF_CdSe" },
  ),
  /** A long protocol with blank lines, indentation and an unbroken word. */
  longText: fieldCase(quantumDotType, NOTES, { raw: multilineLongText }),
  /** Windows line breaks. */
  crlf: fieldCase(quantumDotType, NOTES, { raw: multilineCrlfText }),
  /** HTML of the legacy Word Processor widget. */
  html: fieldCase(quantumDotType, NOTES, { raw: multilineHtmlText }),
  /** A stored list in a single-value property. */
  invalid: fieldCase(quantumDotType, NOTES, { raw: multilineInvalidText }),
  /** A value sent as a JSON number. */
  native: fieldCase(quantumDotType, NOTES, { raw: multilineNativeText }),
  /** Written by a managed property script, so locked. */
  locked: fieldCase(scintillationType, "SCINTILLATION.ACQUISITION_LOG", {
    object: "QD_PL_SCINT_001",
  }),
  /** Locked, a single line. */
  lockedSingleLine: fieldCase(
    scintillationType,
    "SCINTILLATION.ACQUISITION_LOG",
    { object: "QD_PL_SCINT_002" },
  ),
  /** Locked and without a value. */
  lockedEmpty: fieldCase(scintillationType, "SCINTILLATION.ACQUISITION_LOG", {
    raw: undefined,
  }),
} satisfies Record<string, PropertyFieldCase>;
