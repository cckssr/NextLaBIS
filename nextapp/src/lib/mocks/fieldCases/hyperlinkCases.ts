/** Field cases of the HYPERLINK stories. */
import {
  hyperlinkEdgeCaseValues,
  hyperlinkInvalidValues,
  hyperlinkNativeValues,
  hyperlinkUnsafeValues,
} from "../mockHyperlinkValues";
import { quantumDotType } from "../objectTypes/quantumDot";
import { referenceSampleType } from "../objectTypes/referenceSample";
import { scintillationType } from "../objectTypes/scintillation";
import { thermographyType } from "../objectTypes/thermography";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const PROTOCOL_URL = "QUANTUM_DOT_SAMPLE.PROTOCOL_URL";

export const hyperlinkCases = {
  /** Optional, with a description and a short address. */
  typical: fieldCase(scintillationType, "SCINTILLATION.PROTOCOL_URL", {
    object: "QD_PL_SCINT_001",
  }),
  /** The same property on an object where it is unset. */
  empty: fieldCase(scintillationType, "SCINTILLATION.PROTOCOL_URL", {
    object: "QD_PL_SCINT_002",
  }),
  /** Mandatory, not filled (the blank has no certificate). */
  mandatoryEmpty: fieldCase(
    referenceSampleType,
    "REFERENCE_SAMPLE.CERTIFICATE_URL",
    { object: "QD_REF_Blank" },
  ),
  /** A label that needs more than one line. */
  longLabel: fieldCase(scintillationType, "SCINTILLATION.SAFETY_PROTOCOL_URL", {
    object: "QD_PL_SCINT_001",
  }),
  /** A very long address without natural break points. */
  longUrl: fieldCase(quantumDotType, PROTOCOL_URL, {
    raw: hyperlinkEdgeCaseValues[PROTOCOL_URL],
  }),
  /** A file on an FTP server. */
  ftp: fieldCase(thermographyType, "THERMOGRAPHY.RAW_DATA_URL", {
    object: "QD_ST_IRT_001",
  }),
  /** Free text instead of an address. */
  invalid: fieldCase(quantumDotType, PROTOCOL_URL, {
    raw: hyperlinkInvalidValues[PROTOCOL_URL],
  }),
  /** A `javascript:` URL. */
  unsafe: fieldCase(quantumDotType, PROTOCOL_URL, {
    raw: hyperlinkUnsafeValues[PROTOCOL_URL],
  }),
  /** A stored value that is not text. */
  native: fieldCase(quantumDotType, PROTOCOL_URL, {
    raw: hyperlinkNativeValues[PROTOCOL_URL],
  }),
  /** Computed by openBIS (dynamic property), so locked. */
  locked: fieldCase(scintillationType, "SCINTILLATION.DATA_RECORD_URL", {
    object: "QD_PL_SCINT_001",
  }),
  /** Locked and without a value. */
  lockedEmpty: fieldCase(scintillationType, "SCINTILLATION.DATA_RECORD_URL", {
    object: "QD_PL_SCINT_002",
  }),
} satisfies Record<string, PropertyFieldCase>;
