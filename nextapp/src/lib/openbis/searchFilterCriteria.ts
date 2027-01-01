/** Translates the filters of the search page into search criteria. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import {
  groupByRelation,
  toInstants,
  type ActiveFilter,
  type FilterCondition,
  type Range,
} from "@/lib/search/searchFilters";
import { hasTypes, PLACE_KINDS } from "@/lib/search/searchQuery";
import type { RelationId } from "@/lib/search/searchRelations";
import {
  anyCollections,
  anyDatasets,
  anyObjects,
  anyProjects,
  collections,
  datasets,
  datasetsWith,
  excluded,
  instantOfDay,
  objects,
  objectsWith,
  projects,
  spaces,
  withBooleanProperty,
  withCode,
  withCodePart,
  withCollectionType,
  withDate,
  withDatasetType,
  withDateProperty,
  withNamePart,
  withNumberProperty,
  withObjectType,
  withPermId,
  withPerson,
  withProperty,
  withPropertyPart,
  withTag,
} from "./searchCriteria";

type Criteria = (...criteria: unknown[]) => Record<string, unknown>;

/** Searches of a kind: with all of the criteria, or with one of them. */
export const KIND_CRITERIA: Record<
  OpenbisEntityKind,
  { all: Criteria; any: Criteria }
> = {
  SPACE: { all: spaces, any: spaces },
  PROJECT: { all: projects, any: anyProjects },
  COLLECTION: { all: collections, any: anyCollections },
  OBJECT: { all: objects, any: anyObjects },
  DATASET: { all: datasets, any: anyDatasets },
};

/**
 * At least one of the criteria. Each is in a search of its own: side by side,
 * five criteria for properties kept openBIS 7 busy for more than 25 s.
 */
export function oneOf(kind: OpenbisEntityKind, criteria: unknown[]): unknown {
  const { all, any } = KIND_CRITERIA[kind];
  return any(...criteria.map((criterion) => all(criterion)));
}

/** Criteria that all have to match, and other ways to match the same filter. */
export type Alternatives = unknown[][];

/** What is in a place, by the permId of the place, without any if nothing of this kind can be. */
function inPlace(
  kind: OpenbisEntityKind,
  placeKind: OpenbisEntityKind,
  id: string,
): Alternatives {
  if (placeKind === "SPACE") {
    const space = spaces(withCode(id));
    if (kind === "PROJECT" || kind === "OBJECT") return [[space]];
    if (kind === "COLLECTION") return [[projects(space)]];
    // A dataset belongs to an object, a collection, or both.
    return kind === "DATASET"
      ? [[objects(space)], [collections(projects(space))]]
      : [];
  }
  if (placeKind === "PROJECT") {
    const project = projects(withPermId(id));
    if (kind === "COLLECTION") return [[project]];
    // An object of a collection has no project on some servers with 20.10.
    if (kind === "OBJECT") return [[project], [collections(project)]];
    return kind === "DATASET"
      ? [[objects(project)], [collections(project)]]
      : [];
  }
  if (placeKind !== "COLLECTION") return [];
  // openBIS counts the datasets of its objects as well.
  return kind === "OBJECT" || kind === "DATASET"
    ? [[collections(withPermId(id))]]
    : [];
}

/** Those with a related entity that matches all of the criteria. */
export const RELATED: Partial<
  Record<
    OpenbisEntityKind,
    Partial<Record<RelationId, (criteria: unknown[]) => unknown>>
  >
> = {
  OBJECT: {
    parent: (criteria) => objectsWith("PARENTS", criteria),
    child: (criteria) => objectsWith("CHILDREN", criteria),
  },
  DATASET: {
    object: (criteria) => objects(...criteria),
    parent: (criteria) => datasetsWith("PARENTS", criteria),
    child: (criteria) => datasetsWith("CHILDREN", criteria),
  },
};

const WITH_TYPE = {
  OBJECT: withObjectType,
  COLLECTION: withCollectionType,
  DATASET: withDatasetType,
};

/** Both ends of a range, each as a criterion. */
const ends = <T>(
  { from, to }: Range<T>,
  toCriterion: (end: "from" | "to", value: T) => unknown,
) => [
  ...(from === null ? [] : [toCriterion("from", from)]),
  ...(to === null ? [] : [toCriterion("to", to)]),
];

function withPropertyFilter(
  { code, dataType }: PropertyTypeDefinition,
  condition: FilterCondition,
  timeZone: string,
): Alternatives {
  switch (condition.form) {
    case "text":
      return [[withPropertyPart(code, condition.text)]];
    case "numbers":
      return [
        ends(condition.range, (end, value) =>
          withNumberProperty(code, end === "from" ? ">=" : "<=", value),
        ),
      ];
    case "days":
      return [
        ends(
          dataType === "TIMESTAMP"
            ? toInstantEnds(condition.range, timeZone)
            : toDayEnds(condition.range),
          (end, value) => withDateProperty(code, end, value),
        ),
      ];
    case "choice":
      return dataType === "BOOLEAN"
        ? [[withBooleanProperty(code, condition.values[0] === "true")]]
        : condition.values.map((value) => [withProperty(code, value)]);
  }
}

/** The days as openBIS compares them with a DATE. */
const toDayEnds = ({ from, to }: Range<string>): Range<Date> => ({
  from: from === null ? null : instantOfDay(from),
  to: to === null ? null : instantOfDay(to),
});

/** The days as instants. Dates of openBIS have milliseconds, so the last too. */
function toInstantEnds(days: Range<string>, timeZone: string): Range<Date> {
  const { from, to } = toInstants(days, timeZone);
  return {
    from: from === null ? null : new Date(from),
    to: to === null ? null : new Date(Date.parse(to) + 999),
  };
}

/** The criteria of one filter; without any, nothing of this kind can match. */
export function toCriteria(
  kind: OpenbisEntityKind,
  { field: { id, propertyType }, condition }: ActiveFilter,
  timeZone: string,
): Alternatives {
  if (propertyType)
    return withPropertyFilter(propertyType, condition, timeZone);
  if (condition.form === "days") {
    // openBIS has no date of the last change for spaces, and fails.
    if (id === "modified" && kind === "SPACE") return [];
    const range = toInstantEnds(condition.range, timeZone);
    return [
      ends(range, (end, value) => withDate(id === "created", end, value)),
    ];
  }
  if (condition.form === "text")
    // Of a related entity.
    return [[withCodePart(condition.text)], [withNamePart(condition.text)]];
  if (condition.form !== "choice") return [];
  const { values } = condition;
  switch (id) {
    case "type":
      return hasTypes(kind)
        ? values.map((value) => [WITH_TYPE[kind](value)])
        : [];
    case "tag":
      return hasTypes(kind) ? values.map((value) => [withTag(value)]) : [];
    case "by":
      return [[withPerson("Registrator", values[0])]];
    case "changedBy":
      return kind === "SPACE" ? [] : [[withPerson("Modifier", values[0])]];
    case "space":
    case "project":
    case "collection":
      return inPlace(kind, PLACE_KINDS[id], values[0]);
    default:
      throw new Error(`Unknown filter ${id}`);
  }
}

/**
 * The criteria of all filters, each to be in a search of its own (`oneOf`).
 *
 * @returns `null` if nothing of this kind can match, e.g. spaces with a tag
 */
export function toFilterCriteria(
  kind: OpenbisEntityKind,
  filters: readonly ActiveFilter[],
  timeZone: string,
): unknown[] | null {
  const { all, any } = KIND_CRITERIA[kind];
  const criteria: unknown[] = [];
  for (const filter of filters) {
    if (filter.field.relation) continue;
    const found = toCriteria(kind, filter, timeZone).map((both) =>
      all(...both),
    );
    if (filter.isExcluded) criteria.push(...found.map(excluded));
    else if (found.length === 0) return null;
    else criteria.push(found.length === 1 ? found[0] : any(...found));
  }
  for (const { relation, filters: own } of groupByRelation(filters)) {
    const found = toFilterCriteria(relation.kind, own, timeZone);
    const related = RELATED[kind]?.[relation.id];
    if (!found || !related) return null;
    criteria.push(all(related(found)));
  }
  return criteria;
}
