import { describe, expect, it } from "vitest";

import {
  formatPropertyText,
  formatPropertyValue,
  LIST_LIMIT,
} from "./formatPropertyValue";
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

  it.each([null, undefined, "", []])("returns null for %j", (raw) => {
    expect(formatPropertyValue(type("REAL"), raw, format)).toBeNull();
  });
});

describe("formatPropertyValue of a list", () => {
  it("separates numbers by semicolons and writes them for the locale", () => {
    expect(formatPropertyValue(type("ARRAY_REAL"), [1.5, "2.50"], format)).toBe(
      "1,5; 2,5",
    );
  });

  it("keeps an entry that does not parse, and names an empty one", () => {
    expect(formatPropertyValue(type("ARRAY_REAL"), ["58x", 1], format)).toBe(
      "58x; 1",
    );
    expect(
      formatPropertyValue(type("ARRAY_STRING"), ["a, b", ""], format),
    ).toBe("a, b; (empty)");
  });

  it("writes the entries of a multi-value property as single values", () => {
    const terms = type("CONTROLLEDVOCABULARY", {
      multiValue: true,
      vocabularyTerms: [{ code: "CDSE", label: "CdSe" }],
    });
    expect(formatPropertyValue(terms, ["CDSE", "GONE"], format)).toBe(
      "CdSe; GONE",
    );
    const objects = type("OBJECT", { multiValue: true });
    expect(formatPropertyValue(objects, ["20240101000000000-1"], format)).toBe(
      "PRECURSOR_017",
    );
  });

  it("keeps the arrays of a multi-value array apart", () => {
    const arrays = type("ARRAY_INTEGER", { multiValue: true });
    const raw = [[1, 2], [3]];
    expect(formatPropertyValue(arrays, raw, format)).toBe("1; 2 | 3");
    expect(formatPropertyText(arrays, raw, format)).toBe("1; 2\n3");
  });

  it("has a line per text, but numbers in one line", () => {
    expect(formatPropertyText(type("ARRAY_STRING"), ["a", "b"], format)).toBe(
      "a\nb",
    );
    expect(formatPropertyText(type("ARRAY_REAL"), [1, 2], format)).toBe("1; 2");
  });

  it("cuts long arrays and says how much is missing", () => {
    const raw = Array.from({ length: LIST_LIMIT + 7 }, (_, i) => i);
    expect(formatPropertyValue(type("ARRAY_INTEGER"), raw, format)).toMatch(
      /; 49; … \(7 more\)$/,
    );
  });
});
