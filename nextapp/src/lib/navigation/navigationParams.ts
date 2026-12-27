import {
  entityHref,
  parseEntityHref,
  type EntityPageId,
} from "@/lib/utils/entityHref";
import type { NavigationQuery, NavigationSort } from "./model";

// How the browser writes its requests to `/api/navigation/*`, and how the
// routes read them. Entities are written as the paths of their pages.

const SORT_BY = ["changed", "created", "name"] as const;
const DIRECTIONS = ["asc", "desc"] as const;

export function toQueryParams(query: NavigationQuery): URLSearchParams {
  const { parent, sort, text, limit } = query;
  return new URLSearchParams({
    ...(parent && { parent: entityHref(parent.kind, parent.permId) }),
    sort: sort.by,
    direction: sort.direction,
    text,
    limit: String(limit),
  });
}

function parseSort(params: URLSearchParams): NavigationSort | null {
  const by = SORT_BY.find((value) => value === params.get("sort"));
  const direction = DIRECTIONS.find((v) => v === params.get("direction"));
  return by && direction ? { by, direction } : null;
}

/** `null` if something is missing or invalid. */
export function parseQueryParams(
  params: URLSearchParams,
): NavigationQuery | null {
  const sort = parseSort(params);
  const limit = Number(params.get("limit"));
  const parentHref = params.get("parent");
  const parent = parentHref === null ? null : parseEntityHref(parentHref);
  if (!sort || !Number.isInteger(limit) || limit < 1) return null;
  if (parentHref !== null && !parent) return null;
  return {
    parent: parent && {
      kind: parent.kind,
      permId: parent.id as NonNullable<NavigationQuery["parent"]>["permId"],
    },
    sort,
    text: params.get("text") ?? "",
    limit,
  };
}

export function toPageParams(pages: EntityPageId[]): URLSearchParams {
  return new URLSearchParams(
    pages.map(({ kind, id }) => ["page", entityHref(kind, id)]),
  );
}

/** `null` if there is no page, or one of them is no entity page. */
export function parsePageParams(
  params: URLSearchParams,
): EntityPageId[] | null {
  const pages = params.getAll("page").map(parseEntityHref);
  const valid = pages.filter((page) => page !== null);
  return valid.length > 0 && valid.length === pages.length ? valid : null;
}
