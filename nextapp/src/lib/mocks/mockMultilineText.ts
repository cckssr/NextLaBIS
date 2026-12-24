/**
 * Raw MULTILINE_VARCHAR values for `PREPARATION_NOTES` (see
 * `mockPropertyTypes`) beyond the regular value in `quantumDotValues`.
 */
import type { RawPropertyValue } from "@/lib/properties/model";

const longParagraph =
  "The crude product was precipitated with ethanol, centrifuged at 4000 rpm for 5 min and redispersed in hexane. ";

/** A protocol long enough to collapse on small screens. */
export const multilineLongText: RawPropertyValue = [
  "1. Degas 0.2 mmol CdO, 0.8 mmol oleic acid and 10 mL ODE at 120 °C for 1 h.",
  "2. Heat to 300 °C under N₂ until the solution turns clear.",
  "3. Inject 1 mL TOP-Se (1 M) quickly; grow for 3 min.",
  "4. Cool to 240 °C and add the ZnS shell precursors dropwise over 30 min.",
  "",
  "Workup:",
  longParagraph.repeat(3).trim(),
  "",
  "Notes:",
  "  - Batch slightly red-shifted compared to QD_B1_001.",
  "  - Repeat the washing step if the dispersion is turbid.",
  "Supersaturationofthereactionmixturewasnotmeasuredinthisrunbecausetheprobewasunavailable.",
].join("\n");

/** Stored with Windows line breaks (CRLF), e.g. from an import script. */
export const multilineCrlfText: RawPropertyValue =
  "Hot injection at 300 °C.\r\nShell grown with ZnS in 4 cycles.";

/**
 * HTML from a property that used the `Word Processor` widget in the legacy
 * ELN. The plain field shows it as text, tags included.
 */
export const multilineHtmlText: RawPropertyValue =
  "<p>Hot injection at <strong>300 °C</strong>.</p><ul><li>ZnS shell, 4 cycles</li></ul>";

/** A list in a single-value property: an invalid stored value. */
export const multilineInvalidText: RawPropertyValue = ["Step one", "Step two"];

/** Stored as a JSON number: read as its text. */
export const multilineNativeText: RawPropertyValue = 42;
