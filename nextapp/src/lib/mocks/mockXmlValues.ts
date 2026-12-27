/**
 * An XML property without a widget and raw XML values, used by the object
 * types and the XML field's stories. `SPECTRUM_TABLE` uses the
 * `Spreadsheet` widget, so the plain field has a property of its own.
 */
import type {
  PropertyTypeDefinition,
  RawPropertyValue,
} from "@/lib/properties/model";

export const instrumentConfigPropertyType: PropertyTypeDefinition = {
  code: "OPTICAL_SPECTROSCOPY.INSTRUMENT_CONFIG",
  label: "Instrument configuration",
  dataType: "XML",
  description:
    "Settings exported from the spectrometer software, as XML. Kept as exported.",
};

/** A typical value: declaration, comment, attributes, entities, CDATA. */
export const xmlInstrumentConfig: RawPropertyValue = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  "<!-- Exported by FluoroScan 4.2 -->",
  '<instrument model="FS-920" serial="A1-0042">',
  '  <excitation unit="nm">405</excitation>',
  '  <emission start="450" end="750" step="0.5" unit="nm"/>',
  '  <integration unit="ms">200</integration>',
  '  <filter position="1">LP450 &amp; ND1</filter>',
  "  <note><![CDATA[Slit width < 2 nm for this run]]></note>",
  "</instrument>",
].join("\n");

/** One line, as many tools store XML; long lines wrap in view mode. */
export const xmlSingleLine: RawPropertyValue =
  '<instrument model="FS-920"><excitation unit="nm">405</excitation><emission start="450" end="750" step="0.5" unit="nm"/><integration unit="ms">200</integration></instrument>';

/**
 * A value of the `Spreadsheet` widget in the only form openBIS 7 accepts:
 * Base64 JSON in `<DATA>`, without an XML declaration.
 */
export const toSpreadsheetValue = (rows: string[][]): string => {
  const headers = rows[0].map((_, index) => String.fromCharCode(65 + index));
  const sheet = {
    headers,
    data: rows,
    style: {},
    meta: null,
    width: headers.map(() => 80),
  };
  return `<DATA>${btoa(JSON.stringify(sheet))}</DATA>`;
};

/** Many rows: one long unbroken word that must wrap. */
export const xmlSpreadsheetData: RawPropertyValue = toSpreadsheetValue([
  ["nm", "counts"],
  ...Array.from({ length: 24 }, (_, index) => [
    String(590 + index * 5),
    String(1200 + index * 37),
  ]),
]);

/** A long source that collapses on small screens. */
export const xmlLongConfig: RawPropertyValue = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<instrument model="FS-920" serial="A1-0042">',
  ...Array.from(
    { length: 16 },
    (_, index) =>
      `  <point nm="${590 + index * 5}" counts="${1200 + index * 37}"/>`,
  ),
  "</instrument>",
].join("\n");

/** Not well-formed: `<emission>` is closed by `</instrument>`. */
export const xmlNotWellFormed: RawPropertyValue = [
  '<instrument model="FS-920">',
  '  <emission start="450" end="750">',
  "</instrument>",
].join("\n");

/** A list in a single-value property: an invalid stored value. */
export const xmlInvalidList: RawPropertyValue = ["<a/>", "<b/>"];

/** XML has no native JSON form: a number is an invalid stored value. */
export const xmlInvalidNativeValue: RawPropertyValue = 42;

/** One line with a trailing line break, which must survive editing. */
export const xmlTrailingNewline: RawPropertyValue = `${xmlSingleLine as string}\n`;

/** Detector response factors, as a calibration script writes them. */
export const xmlResponseCorrection: RawPropertyValue = [
  '<responseCorrection detector="CCD_SI">',
  '  <factor nm="450">1.082</factor>',
  '  <factor nm="600">1.000</factor>',
  '  <factor nm="750">1.317</factor>',
  "</responseCorrection>",
].join("\n");

/** A scan program with a Base64 detector mask: one long unbroken word. */
export const xmlScanProgram: RawPropertyValue = [
  '<scanProgram axis="2theta" start="10.0" end="80.0" step="0.02">',
  `  <detectorMask encoding="base64">${"AAAB//8AAAD/".repeat(24)}</detectorMask>`,
  "</scanProgram>",
].join("\n");
