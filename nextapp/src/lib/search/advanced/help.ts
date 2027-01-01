/** What the form for an advanced search explains. */
import type { FilterField } from "../searchFilters";
import type { Comparison } from "./comparisons";
import type { Operator, QueryGroup } from "./queryTree";

/** Patterns with a value that each one finds; a test checks them. */
export const PATTERN_TIPS = [
  { pattern: "QD*", tip: "Starts with QD", finds: "QD_B1_001" },
  { pattern: "*_001", tip: "Ends with _001", finds: "QD_B1_001" },
  { pattern: "QD_B?_*", tip: "Any one character for ?", finds: "QD_B1_001" },
  {
    pattern: "*dot*film*",
    tip: "Both texts, in this order",
    finds: "Quantum dots in a polymer film",
  },
] as const;

export const PATTERN_RULE =
  "* is any text, also none, and ? is one character. The pattern has to match the whole value. Upper and lower case matter, except in codes.";

export const COMBINE_TIPS: Record<QueryGroup["combine"], string> = {
  all: "Every condition has to match",
  any: "At least one condition has to match",
  none: "No condition may match",
};

const TEXT_HINTS: Partial<Record<Operator, string>> = {
  contains: "Any part of the text",
  is: "The whole value; upper and lower case matter",
  word: "Whole words, in any order",
  like: "* for any text, ? for one character",
};
const DAY_HINTS: typeof TEXT_HINTS = {
  "<=": "This day included",
  ">=": "This day included",
};

/** Explains a comparison whose name does not say it all. */
export function comparisonHint(
  { id, form, propertyType }: Pick<FilterField, "id" | "form" | "propertyType">,
  { operator, isNot }: Comparison,
): string | undefined {
  // The opposite is listed right below.
  if (isNot || propertyType?.dataType === "OBJECT") return undefined;
  if (form === "days") return DAY_HINTS[operator];
  if (form !== "text") return undefined;
  return id === "code" && operator === "is"
    ? "The whole code"
    : TEXT_HINTS[operator];
}
