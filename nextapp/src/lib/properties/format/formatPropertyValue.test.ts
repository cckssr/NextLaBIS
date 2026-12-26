import { describe, expect, it } from "vitest";

import { formatPropertyValue } from "./formatPropertyValue";
import type { PropertyDataType, PropertyTypeDefinition } from "../model";

const format = {
  locale: "de-DE",
  timeZone: "Europe/Berlin",
  objects: [
    {
      permId: "20240101000000000-1",
      identifier: "/LAB/Q/PRECURSOR_017",
      code: "PRECURSOR_017",
      objectTypeCode: "PRECURSOR",
    },
  ],
};

const type = (
  dataType: PropertyDataType,
  more: Partial<PropertyTypeDefinition> = {},
): PropertyTypeDefinition => ({ code: "P", label: "P", dataType, ...more });

describe("formatPropertyValue", () => {
  it.each([
    ["INTEGER", "12345", "12\u202F345"],
    ["REAL", "4.2", "4,2"],
    ["BOOLEAN", "true", "Yes"],
    ["DATE", "2026-02-12", "12.02.2026"],
    ["OBJECT", "20240101000000000-1", "PRECURSOR_017"],
    ["OBJECT", "20240101000000000-9", "20240101000000000-9"],
    ["VARCHAR", "4.2", "4.2"],
  ] as const)("writes a %s %s as its field does", (dataType, raw, text) => {
    expect(formatPropertyValue(type(dataType), raw, format)).toBe(text);
  });

  it("shows the label of a vocabulary term", () => {
    const vocabulary = type("CONTROLLEDVOCABULARY", {
      vocabularyTerms: [{ code: "N2", label: "Nitrogen" }],
    });
    expect(formatPropertyValue(vocabulary, "N2", format)).toBe("Nitrogen");
  });

  it("shows rich text without its markup", () => {
    const richText = type("MULTILINE_VARCHAR", {
      metaData: { custom_widget: "Word Processor" },
    });
    const html = "<p>CO<sub>2</sub></p>";
    expect(formatPropertyValue(richText, html, format)).toBe("CO2");
    expect(formatPropertyValue(type("MULTILINE_VARCHAR"), html, format)).toBe(
      html,
    );
  });

  it("returns a value that does not parse as stored", () => {
    expect(formatPropertyValue(type("REAL"), "4,2 nm", format)).toBe("4,2 nm");
  });

  it.each([null, undefined, ""])("returns null for %j", (raw) => {
    expect(formatPropertyValue(type("REAL"), raw, format)).toBeNull();
  });
});
