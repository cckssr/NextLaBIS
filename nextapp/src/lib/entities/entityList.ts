/**
 * The objects or datasets a page lists. There can be thousands, so a page gets
 * only the first ones, and the browser asks for more.
 */
import type {
  EntityRef,
  EntityTypeRef,
  OpenbisEntityBase,
  Rel,
} from "@/lib/model/OpenBISModel";
import { parseEntityHref, type EntityPageId } from "@/lib/utils/entityHref";

/** Rows of one page. A list that fits is sorted and searched in the browser. */
export const LIST_PAGE_SIZE = 100;

/** An entity as tables show it. */
export interface EntityTableRow extends Pick<
  OpenbisEntityBase,
  "kind" | "permId" | "code" | "modificationDate"
> {
  /** Name from the properties, see `getEntityName`. */
  name?: string | null;
  /** Projects have none. */
  type?: EntityTypeRef;
  /** Only spaces and projects have one. */
  description?: string;
  /** The object a dataset belongs to, if any. */
  object?: Rel<EntityRef<"OBJECT">>;
  /** The collection an object or dataset is in, if any. */
  collection?: Rel<EntityRef<"COLLECTION">>;
}

/** A part of a list. */
export interface ListPage<T> {
  rows: T[];
  /** How many match in all. */
  total: number;
}

/** Which list it is. */
export interface EntityListId {
  /** Only collections list their datasets this way. */
  kind: "OBJECT" | "DATASET";
  /** Whose page it is on. A project does not list all its objects. */
  place: EntityPageId;
}

/** openBIS cannot sort by a name or by what an entity belongs to. */
export const LIST_SORT_FIELDS = ["code", "type", "modified"] as const;

export interface ListSort {
  field: (typeof LIST_SORT_FIELDS)[number];
  descending: boolean;
}

/** What the browser asks for. */
export interface EntityListQuery extends EntityListId {
  /** Words that all have to occur; without any, everything matches. */
  text: string;
  /** Without it, in the order of registration. */
  sort: ListSort | null;
  /** From 1. */
  page: number;
}

/** Loads one page of a list. An error has a text for the user. */
export type LoadEntityList = (
  query: EntityListQuery,
) => Promise<ListPage<EntityTableRow>>;

/** What a page shows before the user does anything. */
export const firstPageOf = (list: EntityListId): EntityListQuery => ({
  ...list,
  text: "",
  sort: null,
  page: 1,
});

/** Whether there is such a list. */
const hasList = (kind: EntityListId["kind"], place: EntityPageId) =>
  kind === "OBJECT"
    ? ["SPACE", "PROJECT", "COLLECTION"].includes(place.kind)
    : place.kind === "COLLECTION";

/** What the route of the lists reads; `null` if there is no such list. */
export function parseListParams(
  kind: string | null,
  params: URLSearchParams,
): EntityListQuery | null {
  if (kind !== "OBJECT" && kind !== "DATASET") return null;
  const place = parseEntityHref(params.get("in") ?? "");
  const page = Number(params.get("page") ?? 1);
  const sort = params.get("sort");
  const field = LIST_SORT_FIELDS.find((name) => name === sort) ?? null;
  if (!place || !hasList(kind, place)) return null;
  if (!Number.isSafeInteger(page) || page < 1) return null;
  if (sort !== null && !field) return null;
  return {
    kind,
    place,
    text: params.get("text") ?? "",
    sort: field && { field, descending: params.has("descending") },
    page,
  };
}
