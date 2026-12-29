/**
 * Catalogue of raw property values per data type: every form a stored value
 * can take, with the result the data type's codec is expected to give.
 *
 * `source` says where such a value comes from:
 * - `server`: what openBIS 7.1 returns in `properties` (measured in the API
 *   spike, `tools/openbis-spike/analysis/properties.md` on `feature/api-spike`);
 * - `native`: the JSON number/boolean form of the API's typed getters;
 * - `legacy`: values older data or other clients can contain.
 *
 * `propertyValueCases.test.ts` runs every case. `text` is the exact raw text
 * the codec has to write back, for values a lossy parse would change.
 */
import type {
  PropertyDataType,
  RawPropertyValue,
} from "@/lib/properties/model";

export interface PropertyValueCase {
  raw: RawPropertyValue | undefined;
  /** `unknown`: the codec reads it, but it names no term or object. */
  expected: "valid" | "unset" | "invalid" | "unknown";
  source: "server" | "native" | "legacy";
  note: string;
  text?: string;
}

const unset: PropertyValueCase[] = [
  {
    raw: undefined,
    expected: "unset",
    source: "server",
    note: "property absent (how openBIS returns unset values)",
  },
  { raw: null, expected: "unset", source: "native", note: "null" },
  { raw: "", expected: "unset", source: "legacy", note: "empty string" },
];

/** Cases per data type with a single-value codec. */
export const propertyValueCases = {
  INTEGER: [
    ...unset,
    { raw: "42", expected: "valid", source: "server", note: "typical" },
    { raw: "0", expected: "valid", source: "server", note: "zero" },
    { raw: "-273", expected: "valid", source: "server", note: "negative" },
    {
      raw: "2147483648",
      expected: "valid",
      source: "server",
      note: "above 2^31 (Java long, not int)",
    },
    {
      raw: "9007199254740993",
      expected: "valid",
      source: "server",
      note: "above 2^53",
      text: "9007199254740993",
    },
    {
      raw: "9223372036854775807",
      expected: "valid",
      source: "server",
      note: "2^63 − 1, largest Java long",
      text: "9223372036854775807",
    },
    {
      raw: "-9223372036854775808",
      expected: "valid",
      source: "server",
      note: "-2^63, smallest Java long",
      text: "-9223372036854775808",
    },
    {
      raw: "9223372036854775808",
      expected: "invalid",
      source: "legacy",
      note: "2^63, outside the Java long",
    },
    { raw: 42, expected: "valid", source: "native", note: "JSON number" },
    {
      raw: "3.5",
      expected: "invalid",
      source: "legacy",
      note: "decimal (server rejects)",
    },
    {
      raw: " 8 ",
      expected: "valid",
      source: "legacy",
      note: "whitespace: the codec trims it, the server rejects it on write",
    },
    {
      raw: "-20 °C",
      expected: "invalid",
      source: "legacy",
      note: "unit inside the value",
    },
    { raw: "abc", expected: "invalid", source: "legacy", note: "text" },
  ],
  REAL: [
    ...unset,
    { raw: "2.5", expected: "valid", source: "server", note: "typical" },
    {
      raw: "1000.0",
      expected: "valid",
      source: "server",
      note: "server normalises 1e3 and 1000 to 1000.0",
    },
    {
      raw: "4.0",
      expected: "valid",
      source: "server",
      note: "integer written to a REAL property",
    },
    {
      raw: "-273.15",
      expected: "valid",
      source: "server",
      note: "negative, absolute zero in °C",
    },
    {
      raw: "1.0E-15",
      expected: "valid",
      source: "server",
      note: "tiny, Java exponent form (femtoseconds)",
    },
    {
      raw: "6.02214076E23",
      expected: "valid",
      source: "server",
      note: "huge, Avogadro constant",
    },
    {
      raw: "1.5e-3",
      expected: "valid",
      source: "legacy",
      note: "lower-case exponent",
    },
    { raw: "0.0", expected: "valid", source: "server", note: "zero" },
    { raw: 2.5, expected: "valid", source: "native", note: "JSON number" },
    {
      raw: "2,5",
      expected: "invalid",
      source: "legacy",
      note: "comma decimal (server rejects)",
    },
    {
      raw: "n/a",
      expected: "invalid",
      source: "legacy",
      note: "placeholder text",
    },
    { raw: "NaN", expected: "invalid", source: "legacy", note: "not a number" },
  ],
  BOOLEAN: [
    ...unset,
    { raw: "true", expected: "valid", source: "server", note: "true" },
    {
      raw: "false",
      expected: "valid",
      source: "server",
      note: "false is set, not unset",
    },
    { raw: false, expected: "valid", source: "native", note: "JSON boolean" },
    {
      raw: "yes",
      expected: "invalid",
      source: "legacy",
      note: "server would store it as true; never returned",
    },
  ],
  VARCHAR: [
    ...unset,
    { raw: "QD_B1_001", expected: "valid", source: "server", note: "typical" },
    {
      raw: "  spaced  ",
      expected: "valid",
      source: "server",
      note: "whitespace is kept by the server",
    },
    {
      raw: "Ünïcödé — 测试 ✓ µm Å",
      expected: "valid",
      source: "server",
      note: "unicode and unit symbols",
    },
    {
      raw: "x".repeat(10_000),
      expected: "valid",
      source: "server",
      note: "10 000 characters (no length limit)",
    },
    {
      raw: 1001,
      expected: "valid",
      source: "native",
      note: "number in a text property",
    },
    {
      raw: ["A", "B"],
      expected: "invalid",
      source: "legacy",
      note: "list in a single-value property",
    },
  ],
  MULTILINE_VARCHAR: [
    ...unset,
    { raw: "line 1\nline 2", expected: "valid", source: "server", note: "LF" },
    {
      raw: "line 1\r\nline 2",
      expected: "valid",
      source: "server",
      note: "CRLF is kept by the server",
    },
    {
      raw: "<p>Hot injection at <b>300 °C</b></p>",
      expected: "valid",
      source: "server",
      note: "HTML of the Word Processor widget",
    },
  ],
  HYPERLINK: [
    ...unset,
    {
      raw: "https://example.org/x?y=1",
      expected: "valid",
      source: "server",
      note: "https with query",
    },
    {
      raw: "http://192.168.0.12:8080/status",
      expected: "valid",
      source: "server",
      note: "http, IP and port (instrument PC)",
    },
    {
      raw: "ftp://ftp.example.org/data/run_017.zip",
      expected: "valid",
      source: "server",
      note: "ftp",
    },
    {
      raw: "see wiki page",
      expected: "invalid",
      source: "legacy",
      note: "free text",
    },
    {
      raw: "javascript:alert(1)",
      expected: "invalid",
      source: "legacy",
      note: "unsafe scheme",
    },
  ],
  DATE: [
    ...unset,
    { raw: "2026-02-12", expected: "valid", source: "server", note: "typical" },
    {
      raw: "2024-02-29",
      expected: "valid",
      source: "server",
      note: "leap day",
    },
    {
      raw: "1970-01-01",
      expected: "valid",
      source: "server",
      note: "epoch start",
    },
    {
      raw: "2026-02-30",
      expected: "invalid",
      source: "legacy",
      note: "no such day",
    },
    {
      raw: "24.12.2026",
      expected: "invalid",
      source: "legacy",
      note: "German spelling (server rejects)",
    },
  ],
  TIMESTAMP: [
    ...unset,
    {
      raw: "2026-02-13 09:15:00 +0000",
      expected: "valid",
      source: "server",
      note: "server always returns UTC",
    },
    {
      raw: "2026-12-31 23:59:59 +0000",
      expected: "valid",
      source: "server",
      note: "last second of the year",
    },
    {
      raw: "2026-09-30 00:00:00 +0200",
      expected: "valid",
      source: "legacy",
      note: "other offset (openBIS before 7 or a client)",
    },
    {
      raw: 1790719200000,
      expected: "valid",
      source: "native",
      note: "epoch ms",
    },
    {
      raw: "next Friday",
      expected: "invalid",
      source: "legacy",
      note: "free text",
    },
  ],
  CONTROLLEDVOCABULARY: [
    ...unset,
    { raw: "CDSE", expected: "valid", source: "server", note: "official term" },
    {
      raw: "CSPBBR3",
      expected: "valid",
      source: "server",
      note: "unofficial term",
    },
    {
      raw: "GAAS",
      expected: "unknown",
      source: "legacy",
      note: "not a term of the vocabulary",
    },
    { raw: 42, expected: "invalid", source: "legacy", note: "number" },
  ],
  OBJECT: [
    ...unset,
    {
      raw: "20260110101500018-7018",
      expected: "valid",
      source: "server",
      note: "permId (server always returns permIds)",
    },
    {
      raw: "/LAB/QUANTUM_DOTS/PRECURSOR_017",
      expected: "valid",
      source: "legacy",
      note: "identifier (older data)",
    },
    {
      raw: "20250101000000099-9999",
      expected: "unknown",
      source: "server",
      note: "deleted or not visible to the user",
    },
    {
      raw: "Precursor 17",
      expected: "invalid",
      source: "legacy",
      note: "free text",
    },
    { raw: 17, expected: "invalid", source: "legacy", note: "number" },
  ],
  MATERIAL: [
    ...unset,
    {
      raw: "RHODAMINE_6G (DYE)",
      expected: "valid",
      source: "server",
      note: "CODE (TYPE), openBIS 20.10 only; form read from the API code",
    },
    {
      raw: "Rhodamine 6G",
      expected: "invalid",
      source: "legacy",
      note: "free text",
    },
  ],
  XML: [
    ...unset,
    {
      raw: "<root><a>1</a></root>",
      expected: "valid",
      source: "server",
      note: "well-formed",
    },
    {
      raw: "<root><a>",
      expected: "invalid",
      source: "legacy",
      note: "not well-formed (server rejects)",
    },
  ],
  JSON: [
    ...unset,
    {
      raw: '{"a": 1}',
      expected: "valid",
      source: "server",
      note: "object, as sent (not re-formatted)",
    },
    { raw: "[1, 2]", expected: "valid", source: "server", note: "array" },
    {
      raw: '{"big": 12345678901234567890, "f": 1.0}',
      expected: "valid",
      source: "server",
      note: "numbers that a parse/stringify round trip would change",
    },
    {
      raw: "{bad",
      expected: "invalid",
      source: "legacy",
      note: "invalid JSON (server rejects)",
    },
  ],
} satisfies Partial<Record<PropertyDataType, PropertyValueCase[]>>;

/**
 * Raw forms of lists (`ARRAY_*`, multi-value), which have no codec yet, as
 * the server returns them. For the array and multi-value fields (#607).
 */
export const listValueCases = {
  ARRAY_INTEGER: {
    server: [3, 1, 2],
    duplicates: [1, 1],
    legacyStrings: ["1", "2"],
  },
  ARRAY_REAL: { server: [1.5, 0.25], legacyStrings: ["412.5", "587.1"] },
  ARRAY_STRING: { server: ["b", "a", "a"], withComma: ["a,b", "c"] },
  ARRAY_TIMESTAMP: {
    server: ["2026-02-13 08:15:00 +0000", "2026-02-13 13:40:00 +0000"],
  },
  MULTI_VALUE_VARCHAR: { server: ["b", "a"], duplicates: ["a", "a"] },
  MULTI_VALUE_VOCABULARY: {
    server: ["CDSE", "PBS"],
    duplicates: ["CDSE", "CDSE"],
  },
  /** The server removes duplicates and ignores `[]` (the old value stays). */
  MULTI_VALUE_OBJECT: {
    server: ["20260110101500017-7017", "20260110101500018-7018"],
  },
  MULTI_VALUE_ARRAY_INTEGER: { server: [[1, 2], [3]] },
} as const;
