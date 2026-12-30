import { loginHref } from "@/lib/auth/returnPath";
import type { SearchEntities } from "./model";

/** Searches on the server. Opens the login if the session has ended. */
export const requestSearch: SearchEntities = async (text) => {
  const params = new URLSearchParams({ q: text });
  const response = await fetch(`/api/search?${params}`);
  if (response.status === 401) {
    const { pathname, search } = window.location;
    window.location.assign(loginHref(pathname + search));
  }
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};
