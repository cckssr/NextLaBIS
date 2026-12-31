/** Applies an advanced search to mock data, as openBIS would. */
import {
  matchesFilter,
  relatedIds,
  type Codes,
  type MockEntity,
} from "../searchFilterMock";
import type { FilterField } from "../searchFilters";
import type { QueryRelation } from "./queryTree";
import type {
  NumberSign,
  ResolvedCondition,
  ResolvedGroup,
  ResolvedNode,
  TextOperator,
  ValueTest,
} from "./resolveQuery";

export interface MockSearch {
  timeZone: string;
  /** All entities by permId. */
  entities: ReadonlyMap<string, MockEntity>;
  /** Everything in an entity that "Any field" searches. */
  textsOf: (entity: MockEntity) => string[];
}

const COMPARE: Record<NumberSign, (a: number, b: number) => boolean> = {
  "=": (a, b) => a === b,
  "<": (a, b) => a < b,
  "<=": (a, b) => a <= b,
  ">": (a, b) => a > b,
  ">=": (a, b) => a >= b,
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** `*` is any text and `?` any character; the case of letters matters. */
export const toPattern = (text: string) =>
  new RegExp(
    `^${escape(text).replace(/\\\*/g, ".*").replace(/\\\?/g, ".")}$`,
    "su",
  );

const TEXT_TEST: Record<
  TextOperator,
  (value: string, text: string) => boolean
> = {
  is: (value, text) => value === text,
  like: (value, text) => toPattern(text).test(value),
  contains: (value, text) => value.toLowerCase().includes(text.toLowerCase()),
  starts: (value, text) => value.toLowerCase().startsWith(text.toLowerCase()),
  ends: (value, text) => value.toLowerCase().endsWith(text.toLowerCase()),
  word: (value, text) => {
    const words = value.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    return text
      .toLowerCase()
      .split(/\s+/)
      .every((word) => words.includes(word));
  },
};

/** The values of a field that is compared as text or number. */
function valuesOf(
  candidate: MockEntity,
  { id, propertyType }: FilterField,
  { entities, textsOf }: MockSearch,
): string[] {
  const { entity, properties } = candidate;
  if (id === "any") return textsOf(candidate);
  if (id === "code") return [entity.code];
  const raw = properties[id === "name" ? "$NAME" : (propertyType?.code ?? "")];
  const values = [raw ?? []].flat(2).map(String).filter(Boolean);
  // A linked object is found by its permId and code. Some have only its path.
  return propertyType?.dataType === "OBJECT"
    ? values.flatMap((link) => [
        link,
        entities.get(link)?.entity.code ?? link.split("/").at(-1) ?? "",
      ])
    : values;
}

function matchesTest(
  candidate: MockEntity,
  field: FilterField,
  test: ValueTest,
  search: MockSearch,
): boolean {
  switch (test.type) {
    case "exists":
      if (field.id === "collection")
        return (
          "collection" in candidate.entity &&
          Boolean(candidate.entity.collection)
        );
      return valuesOf(candidate, field, search).some(Boolean);
    case "text":
      return valuesOf(candidate, field, search).some((value) =>
        TEXT_TEST[test.operator](
          value,
          // All codes are in upper case.
          value === candidate.entity.code ? test.text.toUpperCase() : test.text,
        ),
      );
    case "numbers":
      return valuesOf(candidate, field, search).some((value) =>
        test.bounds.every((bound) =>
          COMPARE[bound.sign](Number(value), bound.value),
        ),
      );
    case "filter": {
      const codes: Codes = {
        get: (permId) => search.entities.get(permId)?.entity.code,
      };
      return matchesFilter(
        candidate,
        { field, condition: test.condition },
        search.timeZone,
        codes,
      );
    }
  }
}

const matchesCondition = (
  candidate: MockEntity,
  { field, tests, isNot }: ResolvedCondition,
  search: MockSearch,
) =>
  tests.some((test) => matchesTest(candidate, field, test, search)) !== isNot;

/** The entities next to one that a group can be about. */
function relatedTo(
  { entity }: MockEntity,
  relation: QueryRelation,
  { entities }: MockSearch,
): MockEntity[] {
  const ids =
    relation === "collection"
      ? [("collection" in entity && entity.collection?.permId) || []].flat()
      : relatedIds(entity, relation);
  return ids.flatMap((id) => entities.get(id) ?? []);
}

export function matchesQuery(
  candidate: MockEntity,
  node: ResolvedNode,
  search: MockSearch,
): boolean {
  if (node.type === "condition")
    return matchesCondition(candidate, node, search);
  const { relation, ...group } = node;
  return relation
    ? relatedTo(candidate, relation, search).some((related) =>
        matchesItems(related, group, search),
      )
    : matchesItems(candidate, group, search);
}

function matchesItems(
  candidate: MockEntity,
  { combine, items }: ResolvedGroup,
  search: MockSearch,
): boolean {
  const matches = (item: ResolvedNode) => matchesQuery(candidate, item, search);
  if (combine === "all") return items.every(matches);
  return items.some(matches) === (combine === "any");
}
