/** Turns a simple search into an advanced one, and back if that is possible. */
import type { AdvancedForm } from "../model";
import {
  joinExcluded,
  splitExcluded,
  type FilterField,
} from "../searchFilters";
import {
  EMPTY_SEARCH,
  hasTypes,
  PROPERTY_PREFIX,
  searchHref,
  SEARCH_KINDS,
  type SearchFilter,
  type SearchQuery,
} from "../searchQuery";
import { relationPrefix, relationsOf } from "../searchRelations";
import { parseSearchWords } from "../searchWords";
import { formatQuery } from "./queryText";
import {
  EMPTY_GROUP,
  type Condition,
  type QueryGroup,
  type QueryNode,
  type QueryRelation,
} from "./queryTree";

/** Starts on its first page. */
type NewSearch = Omit<SearchQuery, "page">;

type Values = Pick<Condition, "operator" | "values">;

/** A range has the same form for numbers and days. */
function toRange(value: string): Values {
  const [from, to = from] = value.split("..");
  if (!from) return { operator: "<=", values: [to] };
  if (!to) return { operator: ">=", values: [from] };
  return from === to
    ? { operator: "is", values: [from] }
    : { operator: "between", values: [from, to] };
}

const contains = (field: string, text: string): Condition => ({
  type: "condition",
  field,
  operator: "contains",
  isNot: false,
  values: [text],
});

function toNode(
  { id: fullId, value }: SearchFilter,
  { form, isMultiple }: Pick<FilterField, "form" | "isMultiple">,
): QueryNode {
  const field = fullId.slice(relationPrefix(fullId).length);
  const { isExcluded, value: text } = splitExcluded(value);
  if (field === "text")
    return {
      type: "group",
      combine: "any",
      items: [contains("code", text), contains("name", text)],
    };
  const values: Values =
    form === "text"
      ? { operator: "contains", values: [text] }
      : form === "choice"
        ? {
            operator: "is",
            values: isMultiple ? text.split(",").filter(Boolean) : [text],
          }
        : toRange(text);
  return { type: "condition", field, isNot: isExcluded, ...values };
}

/** The same search as conditions. Without a field, a filter is left out. */
export function toAdvanced(
  query: NewSearch,
  fields: readonly FilterField[],
): NewSearch {
  const items: QueryNode[] = parseSearchWords(query.text).map((word) =>
    contains("any", word),
  );
  const related = new Map<string, QueryNode[]>();
  for (const filter of query.filters) {
    const field = fields.find(({ id }) => id === filter.id);
    if (!field) continue;
    const node = toNode(filter, field);
    const relation = relationPrefix(filter.id).slice(0, -1);
    if (!relation) items.push(node);
    else related.set(relation, [...(related.get(relation) ?? []), node]);
  }
  for (const [relation, own] of related) {
    const isGroup = own.length === 1 && own[0].type === "group";
    const group = isGroup
      ? (own[0] as QueryGroup)
      : { ...EMPTY_GROUP, items: own };
    items.push({ ...group, relation: relation as QueryRelation });
  }
  return {
    timeZone: query.timeZone,
    sort: query.sort,
    columns: query.columns,
    text: "",
    filters: [],
    kind: hasTypes(query.kind) ? query.kind : SEARCH_KINDS[0],
    where: formatQuery({ ...EMPTY_GROUP, items }),
  };
}

/** The value of a filter that means the same, if there is one. */
function toFilterValue({ operator, isNot, values }: Condition): string {
  const [first = "", second = ""] = values;
  const text =
    {
      is: values.join(","),
      contains: first,
      between: `${first}..${second}`,
      ">=": `${first}..`,
      "<=": `..${first}`,
    }[operator as string] ?? "";
  return joinExcluded(isNot, text);
}

/** The fields of a kind and of its relatives, as the simple search names them. */
const allFields = (
  kind: SearchQuery["kind"],
  fields: AdvancedForm["fields"],
): FilterField[] => [
  ...(hasTypes(kind) ? fields[kind] : []),
  ...relationsOf(kind).flatMap((relation) =>
    [
      ...fields[relation.kind],
      { id: "text", label: "Code or name", form: "text" } as const,
    ].map((field) => ({ ...field, id: `${relation.id}.${field.id}` })),
  ),
];

/** `null` if text and filters cannot say the same. */
export function toSimple(
  query: SearchQuery,
  tree: QueryGroup,
  fields: AdvancedForm["fields"],
): NewSearch | null {
  const words: string[] = [];
  const filters: SearchFilter[] = [];
  const add = (items: readonly QueryNode[], prefix: string) => {
    for (const item of items) {
      if (item.type === "group") {
        const { relation, ...own } = item;
        if (relation && !prefix)
          add(own.combine === "all" ? own.items : [own], `${relation}.`);
        else if (item.items[0]?.type === "condition")
          filters.push({
            id: `${prefix}text`,
            value: toFilterValue(item.items[0]),
          });
      } else if (item.field === "any" && !prefix)
        words.push(
          /\s/.test(item.values[0]) ? `"${item.values[0]}"` : item.values[0],
        );
      else
        filters.push({
          id: `${prefix}${item.field}`,
          value: toFilterValue(item),
        });
    }
  };
  add(tree.items, "");
  // Filters for properties need a type.
  const isTyped = (prefix: string) =>
    filters.some(
      ({ id, value }) => id === `${prefix}type` && !value.startsWith("!"),
    );
  const isUntyped = filters.some(({ id }) => {
    const prefix = relationPrefix(id);
    return id.startsWith(`${prefix}${PROPERTY_PREFIX}`) && !isTyped(prefix);
  });
  const isUnique = new Set(filters.map(({ id }) => id)).size === filters.length;
  if (!isUnique || isUntyped) return null;
  const simple: NewSearch = {
    where: null,
    sort: query.sort,
    columns: query.columns,
    kind: query.kind,
    timeZone: query.timeZone,
    text: words.join(" "),
    filters,
  };
  // What got lost on the way is missing on the way back.
  const back = toAdvanced(simple, allFields(query.kind, fields));
  const where = formatQuery(tree);
  return back.where === where ? simple : null;
}

/** The form for an advanced search, with the words of a text in it. */
export const advancedSearchHref = (text = "") =>
  searchHref(toAdvanced({ ...EMPTY_SEARCH, text }, []));
