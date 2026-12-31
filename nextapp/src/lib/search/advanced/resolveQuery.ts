/** Checks an advanced search against the fields there are, and reads its values. */
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import { timestampDatePart } from "@/lib/properties/format/dateTime";
import type { SearchOptions } from "../model";
import {
  getFilterFields,
  parseFilterValue,
  toPropertyField,
  type FilterCondition,
  type FilterField,
  type Range,
} from "../searchFilters";
import { PROPERTY_PREFIX } from "../searchQuery";
import { MAX_SEARCH_LENGTH } from "../searchWords";
import {
  ME,
  TEXT_FIELDS,
  TIME_UNITS,
  relatedKind,
  type Condition,
  type Operator,
  type QueryGroup,
  type QueryRelation,
  type TimeUnit,
} from "./queryTree";
import { currentDays, lastDays, nextDay } from "./relativeDays";

export type TextOperator = Extract<
  Operator,
  "is" | "contains" | "starts" | "ends" | "word" | "like"
>;
export type NumberSign = Extract<Operator, "<" | "<=" | ">" | ">="> | "=";

/** What a condition asks of a value. */
export type ValueTest =
  | { type: "exists" }
  | { type: "text"; operator: TextOperator; text: string }
  /** All of them have to be true. */
  | { type: "numbers"; bounds: { sign: NumberSign; value: number }[] }
  /** The same as a filter; days are both included. */
  | { type: "filter"; condition: FilterCondition };

export interface ResolvedCondition {
  type: "condition";
  field: FilterField;
  /** One of them has to match. */
  tests: ValueTest[];
  isNot: boolean;
}

export interface ResolvedGroup {
  type: "group";
  combine: QueryGroup["combine"];
  relation?: QueryRelation;
  items: ResolvedNode[];
}

export type ResolvedNode = ResolvedCondition | ResolvedGroup;

export interface QueryContext {
  /** Without the properties; those of the search are in `propertyTypes`. */
  options: Pick<SearchOptions, "types" | "places" | "tags" | "persons">;
  propertyTypes: readonly PropertyTypeDefinition[];
  timeZone: string;
  now: Date;
  /** For `ME`. */
  userId: string;
}

const EMPTY = "empty";

const TEXT_OPERATORS: readonly Operator[] = [
  "contains",
  "is",
  "starts",
  "ends",
  "word",
  "like",
];

/** How a field can be compared; the first one is the most common. */
export function operatorsOf({
  id,
  form,
  propertyType,
}: Pick<FilterField, "id" | "form" | "propertyType">): Operator[] {
  // openBIS has no search for what lacks e.g. a tag or a name.
  const canBeEmpty = propertyType || id === "collection" || id === "name";
  const empty: Operator[] = canBeEmpty ? [EMPTY] : [];
  if (propertyType?.dataType === "OBJECT") return ["contains", "is", ...empty];
  // Codes are a single word.
  if (id === "code") return TEXT_OPERATORS.filter((name) => name !== "word");
  switch (form) {
    case "text":
      return [...TEXT_OPERATORS, ...empty];
    case "numbers":
      return ["between", "is", "<", "<=", ">", ">=", ...empty];
    case "days":
      return ["between", "is", "<", "<=", ">", ">=", "last", "this", ...empty];
    case "choice":
      return ["is", ...empty];
  }
}

/** All fields for conditions about a kind, those without a property first. */
export function getQueryFields(
  kind: TypedKind,
  { options, propertyTypes }: Pick<QueryContext, "options" | "propertyTypes">,
): FilterField[] {
  const common = getFilterFields(kind, {
    ...options,
    assignments: [],
    related: {},
  }).filter(({ relation }) => !relation);
  const withMe = (field: FilterField): FilterField =>
    field.choiceSource === "persons"
      ? {
          ...field,
          choices: [{ value: ME, label: "Me" }, ...(field.choices ?? [])],
        }
      : field;
  const texts = Object.entries(TEXT_FIELDS).map(([id, label]): FilterField => ({
    id,
    label,
    form: "text",
  }));
  return [
    ...texts,
    ...common.map(withMe),
    ...propertyTypes.flatMap((propertyType) =>
      toPropertyField({ propertyType }),
    ),
  ];
}

/** The test for a day before, after, or between others; `null` if it is none. */
function toDays(
  operator: Operator,
  [first = "", second = ""]: readonly string[],
  today: string,
): Range<string> | null {
  switch (operator) {
    case "<=":
      return { from: null, to: first };
    case ">=":
      return { from: first, to: null };
    case "between":
      return { from: first, to: second };
    case "last": {
      const isCount = /^[1-9]\d{0,3}$/.test(first);
      return isCount && isTimeUnit(second)
        ? lastDays(today, Number(first), second)
        : null;
    }
    case "this":
      return isTimeUnit(first) ? currentDays(today, first) : null;
    default:
      return null;
  }
}

const isTimeUnit = (text: string): text is TimeUnit =>
  (TIME_UNITS as readonly string[]).includes(text);

/** Whether a condition fits its field, except for what only the server knows. */
export const isComplete = (field: FilterField, condition: Condition) =>
  operatorsOf(field).includes(condition.operator) &&
  toTests(field, condition, {
    timeZone: "UTC",
    now: new Date(0),
    userId: ME,
  }) !== null;

/** What the values of a condition ask for, `null` if they make no sense. */
function toTests(
  field: FilterField,
  { operator, values }: Condition,
  { timeZone, now, userId }: Pick<QueryContext, "timeZone" | "now" | "userId">,
): ValueTest[] | null {
  if (operator === EMPTY) return [{ type: "exists" }];
  if (values.length === 0) return null;

  if (field.form === "text") {
    const texts = values.map((v) => v.trim().slice(0, MAX_SEARCH_LENGTH));
    return texts.every(Boolean)
      ? texts.map((text) => ({
          type: "text",
          operator: operator as TextOperator,
          text,
        }))
      : null;
  }

  if (field.form === "numbers") {
    const numbers = values.map((v) => (v.trim() ? Number(v) : NaN));
    if (!numbers.every(Number.isFinite)) return null;
    if (operator === "is")
      return numbers.map((value) => ({
        type: "numbers",
        bounds: [{ sign: "=", value }],
      }));
    const [first, second] = numbers;
    if (operator !== "between")
      return [
        {
          type: "numbers",
          bounds: [{ sign: operator as NumberSign, value: first }],
        },
      ];
    if (second === undefined || first > second) return null;
    return [
      {
        type: "numbers",
        bounds: [
          { sign: ">=", value: first },
          { sign: "<=", value: second },
        ],
      },
    ];
  }

  const toFilter = (value: string): ValueTest | null => {
    const condition = parseFilterValue({ ...field, isMultiple: false }, value);
    return condition && { type: "filter", condition };
  };
  if (field.form === "days" && operator !== "is") {
    const today = timestampDatePart(now.toISOString(), timeZone) ?? "";
    // A day that is none has no day before it.
    const isDay = toFilter(values[0]) !== null;
    if ((operator === "<" || operator === ">") && !isDay) return null;
    const range =
      operator === "<"
        ? { from: null, to: nextDay(values[0], -1) }
        : operator === ">"
          ? { from: nextDay(values[0], 1), to: null }
          : toDays(operator, values, today);
    if (!range) return null;
    const isComplete = operator !== "between" || (range.from && range.to);
    const test = isComplete
      ? toFilter(`${range.from ?? ""}..${range.to ?? ""}`)
      : null;
    return test && [test];
  }
  const tests = values.map((value) =>
    toFilter(field.choiceSource === "persons" && value === ME ? userId : value),
  );
  return tests.every((test) => test !== null) ? tests : null;
}

/**
 * The search with its values read, or what is wrong with it. Leaving out only
 * the wrong conditions would find something else than what was asked for.
 */
export function resolveQuery(
  kind: TypedKind,
  query: QueryGroup,
  context: QueryContext,
): { query: ResolvedGroup | null; problems: string[] } {
  const problems = new Set<string>();

  function resolveCondition(
    condition: Condition,
    fields: readonly FilterField[],
  ): ResolvedCondition | null {
    const { field: id, operator, isNot } = condition;
    const field = fields.find((f) => f.id === id);
    if (!field) {
      problems.add(`There is no field ${id.replace(PROPERTY_PREFIX, "")}.`);
      return null;
    }
    if (!operatorsOf(field).includes(operator)) {
      problems.add(`${field.label} has no comparison “${operator}”.`);
      return null;
    }
    const tests = toTests(field, condition, context);
    if (!tests) {
      const value = condition.values.join(", ");
      problems.add(
        value
          ? `${field.label} cannot be compared with “${value}”.`
          : `${field.label} needs a value.`,
      );
      return null;
    }
    return {
      type: "condition",
      field,
      tests,
      // The test asks for a value, the operator for none.
      isNot: operator === EMPTY ? !isNot : isNot,
    };
  }

  function resolveGroup(
    { combine, relation, items }: QueryGroup,
    parentKind: TypedKind,
    isExcluded: boolean,
  ): ResolvedGroup | null {
    const ownKind = relatedKind(parentKind, relation);
    if (!ownKind) {
      problems.add(`There is no ${relation} for these results.`);
      return null;
    }
    // openBIS ignores that a search with a relation is negated.
    if (relation && isExcluded)
      problems.add(`A group for a ${relation} cannot be in “none of these”.`);
    const fields = getQueryFields(ownKind, context);
    const isNone = combine === "none";
    // Inside a relation, "not" is about the one that is found.
    const isExcludedInside = (relation ? false : isExcluded) !== isNone;
    const resolved = items.flatMap((item): ResolvedNode[] => {
      if (item.isOff) return [];
      const node =
        item.type === "condition"
          ? resolveCondition(item, fields)
          : resolveGroup(item, ownKind, isExcludedInside);
      return node ? [node] : [];
    });
    // Nothing to search for; but for a relation, it asks whether there is one.
    if (resolved.length === 0 && (!relation || items.length > 0)) return null;
    return { type: "group", combine, relation, items: resolved };
  }

  const resolved = resolveGroup(query, kind, false);
  return {
    query: problems.size > 0 ? null : resolved,
    problems: [...problems],
  };
}

/** The properties of the results that are searched, each one once. */
export function resultColumnsOf(node: ResolvedNode): FilterField[] {
  if (node.type === "condition")
    return node.field.propertyType ? [node.field] : [];
  if (node.relation) return [];
  const fields = node.items.flatMap(resultColumnsOf);
  return [...new Map(fields.map((field) => [field.id, field])).values()];
}
