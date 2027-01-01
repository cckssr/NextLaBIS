/** Changes to the tree while the user builds it, and what is wrong with it. */
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import { parseDateText } from "@/lib/properties/format/dateTime";
import { parseNumberInput } from "@/lib/properties/format/numberFormat";
import type { FilterField } from "../searchFilters";
import { valueInputOf } from "./comparisons";
import {
  EMPTY_GROUP,
  relatedKind,
  type Condition,
  type QueryGroup,
  type QueryNode,
  type QueryRelation,
} from "./queryTree";
import { isComplete } from "./resolveQuery";

/** Where a node is: its index in each group, from the outside in. */
export type QueryPath = readonly number[];

export const pathId = (path: QueryPath) => path.join(".");

/** What a new search starts with. */
export const FIRST_CONDITION: Condition = {
  type: "condition",
  field: "any",
  operator: "contains",
  isNot: false,
  values: [""],
};

/** Without a field yet. */
export const NEW_CONDITION: Condition = { ...FIRST_CONDITION, field: "" };

/** In the other mode than the group around it, as "all" in "all" says nothing. */
export const newGroup = (
  outer: QueryGroup["combine"],
  relation?: QueryRelation,
): QueryGroup => ({
  type: "group",
  combine: relation || outer !== "all" ? "all" : "any",
  ...(relation && { relation }),
  items: [NEW_CONDITION],
});

/** The tree with another node at a place, or without the one there. */
export function replaceAt(
  group: QueryGroup,
  [index, ...rest]: QueryPath,
  node: QueryNode | null,
): QueryGroup {
  const items = group.items.flatMap((item, i): QueryNode[] => {
    if (i !== index) return [item];
    if (rest.length > 0)
      return item.type === "group" ? [replaceAt(item, rest, node)] : [item];
    return node ? [node] : [];
  });
  return { ...group, items };
}

/** The items with two of them in each other's place. */
export const swapItems = (
  items: readonly QueryNode[],
  a: number,
  b: number,
): QueryNode[] => items.with(a, items[b]).with(b, items[a]);

/** As the server reads them: `2,5` as `2.5`, `30.09.2026` as `2026-09-30`. */
function normalizeValues(field: FilterField, condition: Condition): string[] {
  const { operator, values } = condition;
  const texts = values.map((value) => value.trim());
  const input = valueInputOf(field, operator);
  if (input === "last" || input === "unit") return texts;
  if (field.form !== "numbers" && field.form !== "days") return texts;
  return texts.map((text) => {
    const parsed =
      field.form === "days" ? parseDateText(text) : parseNumberInput(text);
    return parsed.ok ? String(parsed.value ?? "") : text;
  });
}

function mistakeIn(field: FilterField, condition: Condition): string | null {
  if (isComplete(field, condition)) return null;
  const { values, operator } = condition;
  const input = valueInputOf(field, operator);
  if (input === "choices") return "Choose at least one";
  if (input === "last") return "Enter a whole number";
  if (values.length === 0 || values.some((value) => !value))
    return "Enter a value";
  if (
    input === "range" &&
    isComplete(field, { ...condition, values: [values[0], values[0]] }) &&
    isComplete(field, { ...condition, values: [values[1], values[1]] })
  )
    return "The second value is less than the first";
  return field.form === "days"
    ? "Enter a day, e.g. 2026-02-12"
    : "Enter a number";
}

export interface CheckedQuery {
  /** Without what has not been filled in at all. */
  tree: QueryGroup;
  /** What is wrong, by `pathId` in the tree that was checked. */
  mistakes: Record<string, string>;
}

/** Makes the search out of what was entered. */
export function checkQuery(
  kind: TypedKind,
  group: QueryGroup,
  fieldsOf: (kind: TypedKind) => readonly FilterField[],
): CheckedQuery {
  const mistakes: Record<string, string> = {};

  function check(
    node: QueryNode,
    ofKind: TypedKind,
    path: QueryPath,
    isExcluded: boolean,
  ): QueryNode[] {
    if (node.isOff) {
      const isOff = true;
      const found = checkQuery(
        ofKind,
        { ...EMPTY_GROUP, items: [{ ...node, isOff: false }] },
        fieldsOf,
      );
      return found.tree.items.map((item) => ({ ...item, isOff }));
    }
    if (node.type === "group") {
      const ownKind = relatedKind(ofKind, node.relation);
      if (!ownKind) {
        mistakes[pathId(path)] =
          `There is no ${node.relation} for these results`;
        return [];
      }
      if (node.relation && isExcluded)
        mistakes[pathId(path)] =
          "openBIS cannot search for this in “none of these”";
      const isNegated =
        (!node.relation && isExcluded) !== (node.combine === "none");
      const items = node.items.flatMap((item, index) =>
        check(item, ownKind, [...path, index], isNegated),
      );
      // For a relation, it asks whether there is one.
      return items.length > 0 || node.relation ? [{ ...node, items }] : [];
    }
    if (!node.field) return [];
    const field = fieldsOf(ofKind).find(({ id }) => id === node.field);
    if (!field) {
      mistakes[pathId(path)] = "These results do not have this field";
      return [];
    }
    const condition = { ...node, values: normalizeValues(field, node) };
    const mistake = mistakeIn(field, condition);
    if (mistake) mistakes[pathId(path)] = mistake;
    return [condition];
  }

  const [tree] = check(group, kind, [], false);
  return {
    tree: tree?.type === "group" ? tree : { ...group, items: [] },
    mistakes,
  };
}
