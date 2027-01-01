import {
  xmlInvalidList,
  xmlInvalidNativeValue,
  xmlSpreadsheetData,
  xmlTrailingNewline,
} from "../mockXmlValues";
import { opticalSpectroscopyType } from "../objectTypes/opticalSpectroscopy";
import { xrayDiffractionType } from "../objectTypes/xrayDiffraction";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

export const xmlCases = {
  /** Declaration, comment, attributes, entities and CDATA. */
  typical: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { object: "QD_OP_FL_001" },
  ),
  /** Unset. */
  empty: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { object: "QD_OP_RAMAN" },
  ),
  /** Stored on one line. */
  singleLine: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { object: "QD_OP_PL_TEMP" },
  ),
  /** Many lines. */
  longSource: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { object: "QD_OP_ABS_001" },
  ),
  /** One line with a trailing line break. */
  trailingNewline: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { raw: xmlTrailingNewline },
  ),
  /** Spreadsheet widget data: one long Base64 word. */
  spreadsheet: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.SPECTRUM_TABLE",
    { raw: xmlSpreadsheetData },
  ),
  /** Not well-formed. */
  notWellFormed: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { invalid: true },
  ),
  /** A list in a single-value property. */
  listValue: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { raw: xmlInvalidList },
  ),
  /** A number instead of a string. */
  nativeValue: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
    { raw: xmlInvalidNativeValue },
  ),
  /** Mandatory, long label and a long unbroken word. */
  mandatory: fieldCase(xrayDiffractionType, "XRD.SCAN_PROGRAM", {
    object: "QD_MO_XRD_001",
  }),
  /** Mandatory and unset. */
  mandatoryEmpty: fieldCase(xrayDiffractionType, "XRD.SCAN_PROGRAM", {
    raw: undefined,
  }),
  /** Mandatory and managed by openBIS, so locked. */
  locked: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION",
    { object: "QD_OP_FL_001" },
  ),
  /** Locked and unset. */
  lockedEmpty: fieldCase(
    opticalSpectroscopyType,
    "OPTICAL_SPECTROSCOPY.RESPONSE_CORRECTION",
    { raw: undefined },
  ),
} satisfies Record<string, PropertyFieldCase>;
