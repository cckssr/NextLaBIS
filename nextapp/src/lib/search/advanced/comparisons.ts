/** How the form for an advanced search names and enters each comparison. */
import type { FilterField } from "../searchFilters";
import type { Condition, Operator, TimeUnit } from "./queryTree";
import { operatorsOf } from "./resolveQuery";

export type Comparison = Pick<Condition, "operator" | "isNot">;

/** With "not" for the opposite, if there is one that is worth a choice. */
const TEXT_LABELS: Partial<Record<Operator, [label: string, not?: string]>> = {
  contains: ["contains", "does not contain"],
  is: ["is exactly", "is not exactly"],
  starts: ["starts with", "does not start with"],
  ends: ["ends with", "does not end with"],
  word: ["has the word", "does not have the word"],
  like: ["matches pattern", "does not match pattern"],
};
const NUMBER_LABELS: typeof TEXT_LABELS = {
  is: ["is", "is not"],
  between: ["is between", "is not between"],
  "<": ["is less than"],
  "<=": ["is at most"],
  ">": ["is more than"],
  ">=": ["is at least"],
};
const DAY_LABELS: typeof TEXT_LABELS = {
  is: ["is on", "is not on"],
  between: ["is between", "is not between"],
  "<": ["is before"],
  "<=": ["is until"],
  ">": ["is after"],
  ">=": ["is from"],
  last: ["is in the last", "is not in the last"],
  this: ["is in this", "is not in this"],
};
const LABELS: Record<FilterField["form"], typeof TEXT_LABELS> = {
  text: TEXT_LABELS,
  numbers: NUMBER_LABELS,
  days: DAY_LABELS,
  choice: { is: ["is one of", "is none of"] },
};

const isYesOrNo = ({ propertyType }: FilterField) =>
  propertyType?.dataType === "BOOLEAN";

export function comparisonLabel(
  field: FilterField,
  { operator, isNot }: Comparison,
): string {
  if (operator === "empty") return isNot ? "is not empty" : "is empty";
  if (isYesOrNo(field)) return isNot ? "is not" : "is";
  const [label = operator, not = `not: ${label}`] =
    LABELS[field.form][operator] ?? [];
  return isNot ? not : label;
}

/** Identifies a comparison in the list. */
export const comparisonId = ({ operator, isNot }: Comparison) =>
  isNot ? `not ${operator}` : operator;

/** The choices for a field; the current one is always among them. */
export function comparisonsOf(
  field: FilterField,
  current: Comparison,
): Comparison[] {
  const found = operatorsOf(field).flatMap((operator): Comparison[] => {
    const hasOpposite =
      operator === "empty" ||
      (!isYesOrNo(field) && LABELS[field.form][operator]?.[1] !== undefined);
    return [
      { operator, isNot: false },
      ...(hasOpposite ? [{ operator, isNot: true }] : []),
    ];
  });
  const isKnown = found.some(
    (comparison) => comparisonId(comparison) === comparisonId(current),
  );
  return isKnown ? found : [current, ...found];
}

/** Which inputs a comparison has. */
export type ValueInput =
  "none" | "one" | "list" | "range" | "choices" | "yesNo" | "last" | "unit";

export function valueInputOf(
  field: FilterField,
  operator: Operator,
): ValueInput {
  switch (operator) {
    case "empty":
      return "none";
    case "last":
      return "last";
    case "this":
      return "unit";
    case "between":
      return "range";
    default:
      if (isYesOrNo(field)) return "yesNo";
      if (field.form === "choice") return "choices";
      return operator === "is" && field.form !== "days" ? "list" : "one";
  }
}

const DEFAULT_UNIT: TimeUnit = "day";

const BLANK: Record<ValueInput, string[]> = {
  none: [],
  one: [""],
  list: [],
  range: ["", ""],
  choices: [],
  yesNo: ["true"],
  last: ["", DEFAULT_UNIT],
  unit: ["week"],
};

/** The condition with another comparison; what was entered stays if it fits. */
export function withComparison(
  field: FilterField,
  condition: Condition,
  { operator, isNot }: Comparison,
): Condition {
  const [from, to] = [condition.operator, operator].map((o) =>
    valueInputOf(field, o),
  );
  const entered = condition.values.filter(Boolean);
  const isPlain = (input: ValueInput) =>
    input === "one" || input === "list" || input === "range";
  const values =
    from === to
      ? condition.values
      : isPlain(from) && isPlain(to) && entered.length > 0
        ? to === "list"
          ? entered
          : [entered[0], ...(to === "range" ? [entered[1] ?? ""] : [])]
        : BLANK[to];
  return { ...condition, operator, isNot, values };
}

/** A new condition about a field; a text that was entered stays. */
export function withField(field: FilterField, condition: Condition): Condition {
  const operators = operatorsOf(field);
  const isText = field.form === "text" && operators.includes("contains");
  if (isText && operators.includes(condition.operator))
    return { ...condition, field: field.id };
  const [operator] = operators;
  return {
    type: "condition",
    field: field.id,
    operator,
    isNot: false,
    values: BLANK[valueInputOf(field, operator)],
  };
}

/** The values of a condition as a reader would say them. */
export function describeValues(
  field: FilterField,
  { operator, values }: Condition,
): string {
  const labels = values.map(
    (value) => field.choices?.find((c) => c.value === value)?.label ?? value,
  );
  switch (operator) {
    case "empty":
      return "";
    case "between":
      return labels.join(" and ");
    case "last":
      return `${values[0]} ${values[1]}${values[0] === "1" ? "" : "s"}`;
    default:
      return field.form === "text"
        ? labels.map((label) => `“${label}”`).join(" or ")
        : labels.join(" or ");
  }
}
