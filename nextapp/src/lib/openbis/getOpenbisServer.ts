import type { OpenbisServer } from "./rpc";

/**
 * The openBIS server of this installation, from the environment variable
 * `OPENBIS_URL`. `null` without one: the app then shows mock data and needs no
 * login.
 */
export function getOpenbisServer(): OpenbisServer | null {
  const baseUrl = process.env.OPENBIS_URL?.trim();
  return baseUrl ? { baseUrl } : null;
}
