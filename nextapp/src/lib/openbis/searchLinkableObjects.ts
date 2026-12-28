import type { ObjectSearchQuery, RelatedObject } from "@/lib/objects/model";
import { toRelatedObject } from "@/lib/objects/objectRelations";
import type { SampleDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ROW } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  anyObjects,
  objects,
  withCodePart,
  withCodeStart,
  withIdentifierPart,
  withNamePart,
  withNameStart,
  withObjectType,
  withObjectTypePart,
  withPermId,
} from "./searchCriteria";
import { toObjectRow } from "./toModel";

const SEARCH_LIMIT = 50;

const LAST_CHANGED = {
  ...ROW.OBJECT,
  from: 0,
  count: SEARCH_LIMIT,
  sort: dto("sample.fetchoptions.SampleSortOptions", {
    sortings: [
      dto("common.fetchoptions.Sorting", {
        field: "MODIFICATION_DATE",
        order: dto("common.fetchoptions.SortOrder", { asc: false }),
      }),
    ],
  }),
};

/** A word that occurs in what identifies an object, or in its type. */
const withWord = (word: string) =>
  anyObjects(
    withCodePart(word),
    withNamePart(word),
    withIdentifierPart(word),
    withPermId(word),
    withObjectTypePart(word),
  );

/**
 * Finds objects to link, or for an `OBJECT` property: first those whose code or
 * name starts with the text, then those changed last.
 */
export async function searchLinkableObjects(
  session: OpenbisSession,
  { text, relation, objectTypeCode }: ObjectSearchQuery,
): Promise<RelatedObject[]> {
  const words = text.split(/\s+/).filter(Boolean);
  const criteria = words.map(withWord);
  if (objectTypeCode) criteria.push(withObjectType(objectTypeCode));
  const searches = [objects(...criteria)];
  if (words.length > 0)
    searches.unshift(
      objects(
        anyObjects(withCodeStart(words[0]), withNameStart(words[0])),
        ...criteria,
      ),
    );

  const results = await Promise.all(
    searches.map((search) =>
      callOpenbis<SearchResultDto<SampleDto>>(session, "searchSamples", [
        search,
        LAST_CHANGED,
      ]),
    ),
  );
  const found = results.flatMap((result) => {
    const reader = createDtoReader(result);
    return result.objects.map((ref) =>
      toRelatedObject(toObjectRow(reader, ref), relation),
    );
  });
  return [...new Map(found.map((object) => [object.permId, object])).values()]
    .filter(({ locked }) => !locked)
    .slice(0, SEARCH_LIMIT);
}
