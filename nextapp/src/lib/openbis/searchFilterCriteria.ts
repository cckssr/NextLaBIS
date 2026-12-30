/** Translates the filters of the search page into search criteria. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import {
  toInstants,
  type ActiveFilter,
  type FilterCondition,
  type Range,
} from "@/lib/search/searchFilters";
import { PLACE_KINDS } from "@/lib/search/searchQuery";
import {
  anyCollections,
  anyDatasets,
  anyObjects,
  anyProjects,
  collections,
  datasets,
  instantOfDay,
  objects,
  projects,
  spaces,
  withBooleanProperty,
  withCode,
  withCollectionType,
  withDate,
  withDatasetType,
  withDateProperty,
  withNumberProperty,
  withObjectType,
  withPermId,
  withPerson,
  withProperty,
  withPropertyPart,
  withTag,
} from "./searchCriteria";

type Criteria = (...criteria: unknown[]) => unknown;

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

/** What is in a place, by the permId of the place, or `null` if nothing of this kind can be. */
function inPlace(
  kind: OpenbisEntityKind,
  placeKind: OpenbisEntityKind,
  id: string,
): unknown {
  if (placeKind === "SPACE") {
    const space = spaces(withCode(id));
    if (kind === "PROJECT" || kind === "OBJECT") return space;
    if (kind === "COLLECTION") return projects(space);
    // A dataset belongs to an object, a collection, or both.
    return kind === "DATASET"
      ? oneOf(kind, [objects(space), collections(projects(space))])
      : null;
  }
  if (placeKind === "PROJECT") {
    const project = projects(withPermId(id));
    if (kind === "COLLECTION") return project;
    // An object of a collection has no project on some servers with 20.10.
    if (kind === "OBJECT") return oneOf(kind, [project, collections(project)]);
    return kind === "DATASET"
      ? oneOf(kind, [objects(project), collections(project)])
      : null;
  }
  if (placeKind !== "COLLECTION") return null;
  // openBIS counts the datasets of its objects as well.
  return kind === "OBJECT" || kind === "DATASET"
    ? collections(withPermId(id))
    : null;
}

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
  kind: OpenbisEntityKind,
  { code, dataType }: PropertyTypeDefinition,
  condition: FilterCondition,
  timeZone: string,
): unknown[] {
  switch (condition.form) {
    case "text":
      return [withPropertyPart(code, condition.text)];
    case "numbers":
      return ends(condition.range, (end, value) =>
        withNumberProperty(code, end, value),
      );
    case "days":
      return ends(
        dataType === "TIMESTAMP"
          ? toInstantEnds(condition.range, timeZone)
          : toDayEnds(condition.range),
        (end, value) => withDateProperty(code, end, value),
      );
    case "choice":
      return dataType === "BOOLEAN"
        ? [withBooleanProperty(code, condition.values[0] === "true")]
        : [
            oneOf(
              kind,
              condition.values.map((v) => withProperty(code, v)),
            ),
          ];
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

/** The criteria of one filter; `null` if nothing of this kind can match. */
function toCriteria(
  kind: OpenbisEntityKind,
  { field: { id, propertyType }, condition }: ActiveFilter,
  timeZone: string,
): unknown[] | null {
  if (propertyType)
    return withPropertyFilter(kind, propertyType, condition, timeZone);
  if (condition.form === "days") {
    // openBIS has no date of the last change for spaces, and fails.
    if (id === "modified" && kind === "SPACE") return null;
    const range = toInstantEnds(condition.range, timeZone);
    return ends(range, (end, value) => withDate(id === "created", end, value));
  }
  if (condition.form !== "choice") return null;
  const { values } = condition;
  const hasType = kind !== "SPACE" && kind !== "PROJECT";
  switch (id) {
    case "type":
      return hasType ? [oneOf(kind, values.map(WITH_TYPE[kind]))] : null;
    case "tag":
      return hasType ? [oneOf(kind, values.map(withTag))] : null;
    case "by":
      return [withPerson("Registrator", values[0])];
    case "changedBy":
      return kind === "SPACE" ? null : [withPerson("Modifier", values[0])];
    case "space":
    case "project":
    case "collection": {
      const criterion = inPlace(kind, PLACE_KINDS[id], values[0]);
      return criterion ? [criterion] : null;
    }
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
  const { all } = KIND_CRITERIA[kind];
  const criteria: unknown[] = [];
  for (const filter of filters) {
    const found = toCriteria(kind, filter, timeZone);
    if (!found) return null;
    criteria.push(...found.map((criterion) => all(criterion)));
  }
  return criteria;
}
