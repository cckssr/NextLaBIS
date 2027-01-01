/** Translates an advanced search into search criteria. */
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import { relatedKind } from "@/lib/search/advanced/queryTree";
import type {
  ResolvedCondition,
  ResolvedGroup,
  ResolvedNode,
  ValueTest,
} from "@/lib/search/advanced/resolveQuery";
import type { FilterField } from "@/lib/search/searchFilters";
import {
  collections,
  excluded,
  withAnyPropertyText,
  withBooleanProperty,
  withCodeText,
  withDateProperty,
  withNumberProperty,
  withPropertyText,
  WITHOUT_COLLECTION,
} from "./searchCriteria";
import {
  KIND_CRITERIA,
  RELATED,
  toCriteria,
  type Alternatives,
} from "./searchFilterCriteria";
import { WORD_CRITERIA } from "./wordCriteria";

/** Before every date, and below every number, that a property can have. */
const FIRST_DATE = new Date("0002-01-01T00:00:00Z");
const LOWEST_NUMBER = -1e300;

/** openBIS cannot ask a property of every data type for "any text". */
export function withAnyValue({
  id,
  propertyType,
}: Pick<FilterField, "id" | "propertyType">): Alternatives {
  const code = id === "name" ? "$NAME" : (propertyType?.code ?? "");
  switch (propertyType?.dataType) {
    case "INTEGER":
    case "REAL":
      return [[withNumberProperty(code, ">=", LOWEST_NUMBER)]];
    case "DATE":
    case "TIMESTAMP":
      return [[withDateProperty(code, "from", FIRST_DATE)]];
    case "BOOLEAN":
      return [
        [withBooleanProperty(code, true)],
        [withBooleanProperty(code, false)],
      ];
    default:
      return [[withPropertyText(code, "contains", "")]];
  }
}

function toAlternatives(
  kind: TypedKind,
  field: FilterField,
  test: ValueTest,
  timeZone: string,
): Alternatives {
  const code = field.id === "name" ? "$NAME" : field.propertyType?.code;
  switch (test.type) {
    case "exists":
      return withAnyValue(field);
    case "filter":
      return toCriteria(kind, { field, condition: test.condition }, timeZone);
    case "numbers":
      return [
        test.bounds.map(({ sign, value }) =>
          withNumberProperty(code ?? "", sign, value),
        ),
      ];
    case "text": {
      const { operator, text } = test;
      // openBIS would look for one of several words.
      const texts = operator === "word" ? text.split(/\s+/) : [text];
      if (code)
        return [texts.map((part) => withPropertyText(code, operator, part))];
      if (field.id === "code") return [[withCodeText(operator, text)]];
      // The same as a word in the text field of the page.
      if (operator === "contains")
        return WORD_CRITERIA[kind](text).map((criterion) => [criterion]);
      return [
        [withCodeText(operator, text)],
        texts.map((part) => withAnyPropertyText(operator, part)),
      ];
    }
  }
}

/**
 * A search for the entities of a kind that match.
 *
 * openBIS ignores without an error that a search is negated if there is another
 * one of its kind in it. So "not" is passed on to the conditions: neither A nor
 * B is the same as not A and not B.
 */
export function toQueryCriteria(
  kind: TypedKind,
  query: ResolvedGroup,
  timeZone: string,
): unknown {
  return toSearch(kind, query, false);

  function toSearch(
    ofKind: TypedKind,
    node: ResolvedNode,
    isNegated: boolean,
  ): unknown {
    const { all } = KIND_CRITERIA[ofKind];
    if (node.type === "condition")
      return toConditionSearch(ofKind, node, isNegated);
    const { relation } = node;
    if (!relation) return toGroupSearch(ofKind, node, isNegated);
    const ownKind = relatedKind(ofKind, relation);
    if (!ownKind || isNegated)
      throw new Error(`openBIS cannot search for a ${relation} here`);
    const criteria =
      node.items.length > 0 ? [toGroupSearch(ownKind, node, false)] : [];
    if (relation === "collection")
      // Without criteria, openBIS finds what is in no collection as well.
      return criteria.length > 0
        ? all(collections(...criteria))
        : excluded(all(WITHOUT_COLLECTION));
    const related = RELATED[ofKind]?.[relation];
    if (!related) throw new Error(`${ofKind} has no ${relation}`);
    // Without criteria, openBIS finds datasets without an object as well.
    if (relation === "object" && criteria.length === 0)
      criteria.push(withCodeText("contains", ""));
    return all(related(criteria));
  }

  function toGroupSearch(
    ofKind: TypedKind,
    { combine, items }: ResolvedGroup,
    isNegated: boolean,
  ): unknown {
    const { all, any } = KIND_CRITERIA[ofKind];
    const areNegated = isNegated !== (combine === "none");
    // Not both means that one of them does not match, and the other way round.
    const search = (combine === "all") === areNegated ? any : all;
    return search(...items.map((item) => toSearch(ofKind, item, areNegated)));
  }

  function toConditionSearch(
    ofKind: TypedKind,
    { field, tests, isNot }: ResolvedCondition,
    isNegated: boolean,
  ): unknown {
    const { all, any } = KIND_CRITERIA[ofKind];
    const isExcluded = isNot !== isNegated;
    // openBIS knows only what is in no collection.
    if (field.id === "collection" && tests[0].type === "exists") {
      const without = all(WITHOUT_COLLECTION);
      return isExcluded ? without : excluded(without);
    }
    const found = tests
      .flatMap((test) => toAlternatives(ofKind, field, test, timeZone))
      .map((criteria) => all(...criteria));
    if (isExcluded) return all(...found.map(excluded));
    return found.length === 1 ? found[0] : any(...found);
  }
}
