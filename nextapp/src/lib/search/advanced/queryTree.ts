/** What the advanced search looks for: conditions in groups, as a tree. */
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import { PROPERTY_PREFIX } from "../searchQuery";
import { relationsOf } from "../searchRelations";

/**
 * How a value is compared. `is` with several values means one of them. The
 * operators from `last` on take the unit of time as their last value, those
 * without a value none.
 */
export const OPERATORS = [
  "is",
  "contains",
  "starts",
  "ends",
  "word",
  "like",
  "<",
  "<=",
  ">",
  ">=",
  "between",
  "last",
  "this",
  "empty",
] as const;
export type Operator = (typeof OPERATORS)[number];

export const TIME_UNITS = ["day", "week", "month", "year"] as const;
export type TimeUnit = (typeof TIME_UNITS)[number];

/** Stands for the user who searches, so that a link fits for everybody. */
export const ME = "@me";

export interface Condition {
  type: "condition";
  /** `FilterField.id`, or one of `TEXT_FIELDS`. */
  field: string;
  operator: Operator;
  /** Finds what the condition does not, also what has no value. */
  isNot: boolean;
  /** As text, e.g. `["2.5", "6"]` for `between`. */
  values: string[];
  /** Kept in the form, but not searched. */
  isOff?: boolean;
}

export const QUERY_RELATIONS = [
  "parent",
  "child",
  "object",
  "collection",
] as const;
export type QueryRelation = (typeof QUERY_RELATIONS)[number];

export interface QueryGroup {
  type: "group";
  /** How many of the items have to match. */
  combine: "all" | "any" | "none";
  /** The items are about an entity next to the result, the same for all. */
  relation?: QueryRelation;
  items: QueryNode[];
  isOff?: boolean;
}

export type QueryNode = Condition | QueryGroup;

/** Fields that only the advanced search has, for all kinds with types. */
export const TEXT_FIELDS = { any: "Any field", code: "Code", name: "Name" };

/** Each condition is a search of its own in openBIS, and costs up to 1 s. */
export const MAX_CONDITIONS = 20;
/** In all conditions together, as each one of a list is a search, too. */
export const MAX_VALUES = 100;
/** Of groups, with the outermost one. */
export const MAX_DEPTH = 5;

export const EMPTY_GROUP: QueryGroup = {
  type: "group",
  combine: "all",
  items: [],
};

/** The kind of the entities a group is about. */
export function relatedKind(
  kind: TypedKind,
  relation: QueryRelation | undefined,
): TypedKind | null {
  if (!relation) return kind;
  if (relation === "collection")
    return kind === "COLLECTION" ? null : "COLLECTION";
  return relationsOf(kind).find(({ id }) => id === relation)?.kind ?? null;
}

/** All conditions, also those about related entities. */
export const conditionsOf = (node: QueryNode): Condition[] =>
  node.type === "condition" ? [node] : node.items.flatMap(conditionsOf);

/** The codes of all properties in it. */
export const propertyCodesIn = (node: QueryNode): string[] => [
  ...new Set(
    conditionsOf(node).flatMap(({ field }) =>
      field.startsWith(PROPERTY_PREFIX)
        ? field.slice(PROPERTY_PREFIX.length)
        : [],
    ),
  ),
];
