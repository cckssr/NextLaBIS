/**
 * An XML property without a widget and raw XML values for the XML field's
 * stories. `SPECTRUM_TABLE` in `mockPropertyTypes` uses the `Spreadsheet`
 * widget, so the plain field gets a property of its own here.
 */
import type {
  PropertyTypeDefinition,
  RawPropertyValue,
} from "@/lib/properties/model";

export const instrumentConfigPropertyType: PropertyTypeDefinition = {
  code: "INSTRUMENT_CONFIG",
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
 * Spreadsheet data as the openBIS ELN stores it (base64 JSON in `<DATA>`):
 * one long unbroken word that must wrap.
 */
export const xmlSpreadsheetData: RawPropertyValue =
  '<?xml version="1.0" encoding="UTF-8"?><DATA>' +
  "eyJoZWFkZXJzIjpbIkEiLCJCIiwiQyJdLCJkYXRhIjpbWyJubSIsImNvdW50cyIsIiJdLFsiNTkwIiwiMTIwNCIsIiJdLFsiNTk1IiwiMTU4OCIsIiJdXSwic3R5bGUiOnt9LCJtZXRhIjpudWxsLCJ3aWR0aCI6WzUwLDUwLDUwXX0=".repeat(
    4,
  ) +
  "</DATA>";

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
