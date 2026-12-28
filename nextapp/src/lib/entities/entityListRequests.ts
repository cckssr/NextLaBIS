import { entityHref, entityKindPath } from "@/lib/utils/entityHref";
import type {
  EntityListQuery,
  EntityTableRow,
  ListPage,
  LoadEntityList,
} from "./entityList";
import { ENTITIES_ROUTE, SESSION_ENDED } from "./entityRequests";

/** What `parseListParams` reads. */
export function toListParams({
  place,
  text,
  sort,
  page,
}: EntityListQuery): URLSearchParams {
  const params = new URLSearchParams({
    in: entityHref(place.kind, place.id),
    page: String(page),
  });
  if (text) params.set("text", text);
  if (sort) params.set("sort", sort.field);
  if (sort?.descending) params.set("descending", "");
  return params;
}

/**
 * Asks the server for one page of a list.
 *
 * @throws With a text for the user
 */
export const requestEntityList: LoadEntityList = async (query) => {
  const response = await fetch(
    `${ENTITIES_ROUTE}${entityKindPath(query.kind)}?${toListParams(query)}`,
  ).catch(() => null);
  if (!response?.ok)
    throw new Error(
      response?.status === 401
        ? SESSION_ENDED
        : "The server did not answer as expected.",
    );
  const { rows, total }: ListPage<EntityTableRow> = await response.json();
  return {
    total,
    // JSON has no dates.
    rows: rows.map((row) => ({
      ...row,
      modificationDate: new Date(row.modificationDate),
    })),
  };
};
