import { loginHref } from "@/lib/auth/returnPath";
import type { LoadFilterChoices, SearchEntities } from "./model";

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

/** What a filter offers. */
export const requestFilterChoices: LoadFilterChoices = (source) =>
  load(`/api/search/choices?of=${source}`);
