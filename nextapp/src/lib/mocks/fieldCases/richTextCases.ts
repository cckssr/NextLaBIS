/** Field cases of the rich text stories (`Word Processor` widget). */
import {
  richTextElnFormats,
  richTextImported,
  richTextPlain,
  richTextReport,
} from "../mockRichText";
import { elnEntry2010Type } from "../objectTypes/elnEntry2010";
import { thermalAnalysisType } from "../objectTypes/thermalAnalysis";
import { fieldCase, type PropertyFieldCase } from "./fieldCase";

const EVALUATION = "THERMAL_ANALYSIS.EVALUATION";

export const richTextCases = {
  /** Headings, table, image, lists. */
  typical: fieldCase(thermalAnalysisType, EVALUATION, {
    raw: richTextReport,
  }),
  /** A paragraph and a list. */
  short: fieldCase(thermalAnalysisType, EVALUATION, {
    object: "QD_TA_DTA_001",
  }),
  /** Unset. */
  empty: fieldCase(thermalAnalysisType, EVALUATION, { raw: undefined }),
  /** Without a description; the document of an ELN entry. */
  document: fieldCase(elnEntry2010Type, "$DOCUMENT", { object: "ENTRY1" }),
  /** Colours, sizes, markers, media. */
  elnFormats: fieldCase(thermalAnalysisType, EVALUATION, {
    raw: richTextElnFormats,
  }),
  /** Text without markup. */
  plain: fieldCase(thermalAnalysisType, EVALUATION, { raw: richTextPlain }),
  /** With code, which the editor cannot keep. */
  imported: fieldCase(thermalAnalysisType, EVALUATION, {
    raw: richTextImported,
  }),
  /** A stored list in a single-value property. */
  invalid: fieldCase(thermalAnalysisType, EVALUATION, {
    raw: ["Run one", "Run two"],
  }),
} satisfies Record<string, PropertyFieldCase>;
