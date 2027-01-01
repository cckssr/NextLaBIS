/** What openBIS 7 makes of a pattern; measured, see docs/modules/settings.md. */
import type {
  PropertyAssignment,
  PropertyDataType,
  PropertyPatternType,
} from "@/lib/properties/model";

type PatternKind = Exclude<PropertyPatternType, "NONE">;

interface PatternHelp {
  rule: string;
  examples: { pattern: string; tip: string }[];
  /** What is special about the data type. */
  note?: string;
}

const PATTERN_TYPE_LABELS: Record<PropertyPatternType, string> = {
  NONE: "Any value",
  PATTERN: "Pattern",
  RANGES: "Ranges",
  VALUES: "Values",
};

/** openBIS checks patterns only for data types that are one plain text. */
export const canHavePattern = ({ dataType }: { dataType: PropertyDataType }) =>
  !dataType.startsWith("ARRAY_") &&
  !["OBJECT", "BOOLEAN", "CONTROLLEDVOCABULARY", "JSON", "XML"].includes(
    dataType,
  );

/**
 * The kinds of limits that make sense. openBIS accepts ranges for every data
 * type, but of dates and links none fits, and of texts only numbers.
 *
 * @param current Stays in the list, because someone has chosen it
 */
export const getPatternTypes = (
  dataType: PropertyDataType,
  current: PropertyPatternType,
) =>
  (Object.keys(PATTERN_TYPE_LABELS) as PropertyPatternType[])
    .filter(
      (type) =>
        type === current ||
        (type === "RANGES"
          ? ["INTEGER", "REAL"].includes(dataType)
          : // openBIS compares the text of a time in its own time zone.
            type !== "VALUES" || dataType !== "TIMESTAMP"),
    )
    .map((value) => ({ value, label: PATTERN_TYPE_LABELS[value] }));

const TEXT_PATTERNS = [
  { pattern: "[A-Z]{2}[0-9]+", tip: "Two capitals, then digits: AB12" },
  { pattern: "[^ ]+", tip: "No spaces" },
  { pattern: "(?i)si.*", tip: "Starts with “si” or “SI”" },
];

const REGEX: Partial<Record<PropertyDataType, Omit<PatternHelp, "rule">>> = {
  INTEGER: {
    examples: [
      { pattern: "[0-9]{4}", tip: "Four digits" },
      { pattern: "[0-9]*0", tip: "Ends with 0" },
    ],
  },
  REAL: {
    examples: [
      { pattern: "[0-9]+\\.[0-9]{1,2}", tip: "At most two decimals: 5.25" },
    ],
    note: "openBIS reads 5 as 5.0, so whole numbers need the “.0”, too.",
  },
  DATE: {
    examples: [
      { pattern: "2026-.*", tip: "A day in 2026" },
      { pattern: ".*-01", tip: "First day of a month" },
    ],
    note: "Dates look like 2026-03-01.",
  },
  TIMESTAMP: {
    examples: [{ pattern: "2026-.*", tip: "A time in 2026" }],
    note: "Times look like 2026-03-01 14:30:00 +0100, in the time zone of the server.",
  },
  HYPERLINK: {
    examples: [
      { pattern: "https://doi\\.org/.*", tip: "Only links to doi.org" },
    ],
  },
  MULTILINE_VARCHAR: {
    examples: TEXT_PATTERNS,
    note: "“.” stands for every character but a line break.",
  },
};

const VALUES: Partial<Record<PropertyDataType, string>> = {
  INTEGER: '"5", "10"',
  REAL: '"5.0", "7.5"',
  DATE: '"2026-03-01", "2026-09-01"',
  TIMESTAMP: '"2026-03-01 13:30:00 +0000"',
  HYPERLINK: '"https://a.org", "https://b.org"',
};

const RANGE_NOTES: Partial<Record<PropertyDataType, string>> = {
  INTEGER: undefined,
  REAL: "Decimals are ignored: 10.9 is within 1-10.",
  VARCHAR: "Only texts that are a number fit.",
  MULTILINE_VARCHAR: "Only texts that are a number fit.",
};

/** How to write a limit for values of a data type. */
export function getPatternHelp(
  type: PatternKind,
  dataType: PropertyDataType,
): PatternHelp {
  if (type === "PATTERN")
    return {
      rule: "A regular expression that fits the whole value. Upper and lower case differ.",
      ...(REGEX[dataType] ?? { examples: TEXT_PATTERNS }),
    };
  if (type === "RANGES")
    return {
      rule: "Whole numbers from and to, both included. Separate several ranges with commas.",
      examples: [
        { pattern: "1-10, 20-30", tip: "1 to 10, or 20 to 30" },
        { pattern: "(-10)-5", tip: "−10 to 5" },
      ],
      note:
        dataType in RANGE_NOTES
          ? RANGE_NOTES[dataType]
          : "No value of this data type fits a range. Use a pattern instead.",
    };
  return {
    rule: "Each value in quotation marks, separated by commas. Upper and lower case differ.",
    examples: [
      { pattern: VALUES[dataType] ?? '"low", "high"', tip: "Only these" },
    ],
    note:
      dataType === "REAL"
        ? "Whole numbers need “.0”, because openBIS reads 5 as 5.0."
        : dataType === "TIMESTAMP"
          ? "Times have to be in the time zone of the server."
          : "A value cannot contain a comma or a quotation mark. To let users choose from a list, use a vocabulary.",
  };
}

const RANGE = /^(\(-?\d+\)|-?\d+)-(\(-?\d+\)|-?\d+)$/;

/** Parts between the commas; one at the end is allowed. */
const toParts = (pattern: string) =>
  pattern
    .replace(/,\s*$/, "")
    .split(",")
    .map((part) => part.trim());

/**
 * Why a limit cannot be saved, or would let no value through; `null` if there
 * is nothing to say. openBIS checks regular expressions itself.
 *
 * @param stored The limit that openBIS has. It must not block other changes.
 */
export function getPatternError(
  {
    pattern = "",
    patternType = "NONE",
    propertyType: { dataType },
  }: Pick<PropertyAssignment, "pattern" | "patternType" | "propertyType">,
  stored?: Pick<PropertyAssignment, "pattern" | "patternType">,
): string | null {
  if (patternType === "NONE") return null;
  if (!pattern.trim()) return "Enter a value";
  if (pattern === stored?.pattern && patternType === stored.patternType)
    return null;
  if (patternType === "RANGES")
    return toParts(pattern).every((part) => RANGE.test(part.replace(/\s/g, "")))
      ? null
      : "Write ranges of whole numbers: 1-10, 20-30";
  if (patternType !== "VALUES") return null;
  const parts = toParts(pattern);
  if (!parts.every((part) => /^"[^"]+"$/.test(part)))
    return 'Put each value in quotation marks, with commas between them: "low", "high"';
  const whole = parts.find((part) => /^"-?\d+"$/.test(part));
  return dataType === "REAL" && whole
    ? `Write ${whole} as ${whole.replace(/"$/, '.0"')}`
    : null;
}
