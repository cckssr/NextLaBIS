import { loginHref } from "@/lib/auth/returnPath";
import { entityKindPath } from "@/lib/utils/entityHref";
import type {
  LoadFilterChoices,
  LoadKindProperties,
  SearchEntities,
} from "./model";

/** Opens the login if the session has ended. */
async function load(route: string) {
  const response = await fetch(route);
  if (response.status === 401) {
    const { pathname, search } = window.location;
    window.location.assign(loginHref(pathname + search));
  }
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
}

/** Searches on the server. */
export const requestSearch: SearchEntities = (text) =>
  load(`/api/search?${new URLSearchParams({ q: text })}`);

/** The properties for the conditions of an advanced search. */
export const requestKindProperties: LoadKindProperties = (kind) =>
  load(`/api/search/properties?kind=${entityKindPath(kind).slice(1)}`);

/** What a filter offers. */
export const requestFilterChoices: LoadFilterChoices = (source) =>
  load(`/api/search/choices?of=${source}`);
