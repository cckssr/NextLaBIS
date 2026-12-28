import {
  LIST_PAGE_SIZE,
  type EntityListQuery,
  type ListPage,
  type ListSort,
} from "@/lib/entities/entityList";
import type { WithName } from "@/lib/entities/model";
import type { OpenbisDataset, OpenbisObject } from "@/lib/model/OpenBISModel";
import type { EntityPageId } from "@/lib/utils/entityHref";
import type { DataSetDto, SampleDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ROW, sortBy } from "./fetchOptions";
import { withPlace, type Place } from "./objectPlace";
import { callOpenbis, type OpenbisSession } from "./rpc";
import {
  anyDatasets,
  anyObjects,
  collections,
  datasets,
  objects,
  projects,
  withCodePart,
  withDatasetTypePart,
  withNamePart,
  withObjectTypePart,
  withPermId,
  withProperty,
} from "./searchCriteria";
import { toDatasetRow, toObjectRow } from "./toModel";

const toPlace = ({ kind, id }: EntityPageId) => ({ kind, permId: id }) as Place;

const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean);

const SORT_FIELD: Record<ListSort["field"], string> = {
  code: "CODE",
  type: "TYPE",
  modified: "MODIFICATION_DATE",
};

/**
 * Which rows to send, and in which order. Many entities can have the same type
 * or date; without a second field that tells them apart, openBIS 7 repeats some
 * of them on the next page and leaves out others.
 */
const pageOptions = (
  kind: "sample" | "dataset",
  { sort, page }: Pick<EntityListQuery, "sort" | "page">,
) => ({
  from: (page - 1) * LIST_PAGE_SIZE,
  count: LIST_PAGE_SIZE,
  sort: sortBy(
    kind,
    sort
      ? { field: SORT_FIELD[sort.field], descending: sort.descending }
      : { field: "REGISTRATION_DATE" },
    // The code of a component is unique only in its container.
    { field: kind === "sample" ? "IDENTIFIER" : "CODE" },
  ),
});

/** The objects a page lists, for a project those of `isInProjectOverview`. */
function listedObjects(place: Place): unknown[] {
  if (place.kind !== "PROJECT") return withPlace(place);
  return [
    anyObjects(
      objects(...withPlace(place)),
      objects(
        // Not by the project of the object, which 20.10 can leave out.
        collections(projects(withPermId(place.permId))),
        // In a search, openBIS 7 accepts internal codes with `$` too.
        withProperty("$SHOW_IN_PROJECT_OVERVIEW", "true"),
      ),
    ),
  ];
}

/** Loads one page of the objects a space, project, or collection lists. */
export async function fetchObjectList(
  session: OpenbisSession,
  { place, text, ...page }: EntityListQuery,
): Promise<ListPage<WithName<OpenbisObject>>> {
  const withWord = (word: string) =>
    anyObjects(
      withCodePart(word),
      withNamePart(word),
      withObjectTypePart(word),
      // Only there, the table says the collection of each object.
      ...(place.kind === "PROJECT" ? [collections(withCodePart(word))] : []),
    );
  const result = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [
      objects(...listedObjects(toPlace(place)), ...wordsOf(text).map(withWord)),
      { ...ROW.OBJECT, ...pageOptions("sample", page) },
    ],
  );
  const reader = createDtoReader(result);
  return {
    rows: result.objects.map((ref) => toObjectRow(reader, ref)),
    total: result.totalCount,
  };
}

/**
 * Loads one page of the datasets of a collection. openBIS includes those of its
 * objects.
 */
export async function fetchDatasetList(
  session: OpenbisSession,
  { place, text, ...page }: EntityListQuery,
): Promise<ListPage<WithName<OpenbisDataset>>> {
  const withWord = (word: string) =>
    anyDatasets(
      withCodePart(word),
      withNamePart(word),
      withDatasetTypePart(word),
      objects(withCodePart(word)),
    );
  const result = await callOpenbis<SearchResultDto<DataSetDto>>(
    session,
    "searchDataSets",
    [
      datasets(
        collections(withPermId(place.id)),
        ...wordsOf(text).map(withWord),
      ),
      { ...ROW.DATASET, ...pageOptions("dataset", page) },
    ],
  );
  const reader = createDtoReader(result);
  return {
    rows: result.objects.map((ref) => toDatasetRow(reader, ref)),
    total: result.totalCount,
  };
}
