/** Query parameter of the login page: where to go afterwards. */
const RETURN_PARAM = "from";

/** Link to the login page that leads back to `path`. */
export function loginHref(path: string | null): string {
  const returnPath = toReturnPath(path);
  return returnPath === "/"
    ? "/login"
    : `/login?${new URLSearchParams({ [RETURN_PARAM]: returnPath })}`;
}

/**
 * Where to go after the login. Anyone can write the parameter into a link, so
 * only pages of this app count; everything else leads to the start page.
 */
export function toReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  const base = "http://localhost";
  // Browsers read "//host" and "/\host" as another server, as `URL` does.
  if (!URL.canParse(value, base)) return "/";
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname === "/login") return "/";
  // Resolving "/.//host" gives a path that starts with "//".
  return url.pathname.startsWith("//") ? "/" : url.pathname + url.search;
}
