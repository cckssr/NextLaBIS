// Mock data provider for the lists of entity pages

import { getMockDatasets, getMockObjects } from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type { OpenbisDataset, OpenbisObject } from "@/lib/model/OpenBISModel";
import { isInProjectOverview } from "@/lib/projects/isInProjectOverview";
import type { EntityPageId } from "@/lib/utils/entityHref";
import {
  LIST_PAGE_SIZE,
  type EntityListQuery,
  type ListPage,
  type ListSort,
} from "./entityList";
import type { WithName } from "./model";

type Listed = WithName<OpenbisObject | OpenbisDataset>;

/** Whether the page of the place lists this object. */
function isListed(object: OpenbisObject, { kind, id }: EntityPageId): boolean {
  if (kind === "COLLECTION") return object.collection?.permId === id;
  if (kind === "SPACE")
    return object.space?.permId === id && !object.project && !object.collection;
  if (object.project?.permId !== id) return false;
  const { assignments, properties } = getMockProperties(object);
  return isInProjectOverview(object, assignments, properties);
}

const SORT_KEY: Record<ListSort["field"], (row: Listed) => string> = {
  code: ({ code }) => code,
  type: ({ type }) => type.code,
  modified: ({ modificationDate }) => modificationDate.toISOString(),
};

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** What the search looks through, as `fetchEntityList` does. */
function searchTextOf(row: Listed, place: EntityPageId): string {
  const owner =
    row.kind === "DATASET"
      ? row.object
      : place.kind === "PROJECT"
        ? row.collection
        : null;
  return [row.code, row.name, row.type.code, owner?.code]
    .join("\n")
    .toLowerCase();
}

function pageOf<T extends Listed>(
  all: T[],
  { place, text, sort, page }: EntityListQuery,
): ListPage<T> {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = all.filter((row) => {
    const searched = searchTextOf(row, place);
    return words.every((word) => searched.includes(word));
  });
  if (sort) {
    const keyOf = SORT_KEY[sort.field];
    const direction = sort.descending ? -1 : 1;
    // Like openBIS, as plain text.
    found.sort((a, b) => direction * compare(keyOf(a), keyOf(b)));
  }
  const start = (page - 1) * LIST_PAGE_SIZE;
  return {
    rows: found.slice(start, start + LIST_PAGE_SIZE),
    total: found.length,
  };
}

/** See `getEntityList`. */
export const getObjectListMock = (query: EntityListQuery) =>
  pageOf(
    getMockObjects()
      .filter((object) => isListed(object, query.place))
      .map(withMockName),
    query,
  );

/** The same for datasets. */
export const getDatasetListMock = (query: EntityListQuery) =>
  pageOf(
    getMockDatasets()
      // openBIS sets the collection of an object's dataset too.
      .filter(({ collection }) => collection?.permId === query.place.id)
      .map(withMockName),
    query,
  );
