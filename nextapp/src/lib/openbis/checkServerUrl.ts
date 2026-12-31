/**
 * Checks the address of the openBIS server before the first request, because a
 * wrong one would only show up as a failed login.
 *
 * @returns What is wrong with it, for the operator; `null` if it is fine
 */
export function checkServerUrl(address: string): string | null {
  const url = URL.parse(address);
  if (!url || !["http:", "https:"].includes(url.protocol))
    return "OPENBIS_URL must start with https:// or http://, e.g. https://openbis.example.org";
  if (url.pathname !== "/" || url.search || url.hash)
    // Only the origin: an address can contain a password.
    return `OPENBIS_URL must not have a path. Set it to ${url.origin}`;
  return null;
}
