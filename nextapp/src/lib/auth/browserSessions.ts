import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { OpenbisServer } from "@/lib/openbis/rpc";
import { fetchSessionUser, logout } from "@/lib/openbis/session";
import { createMemorySessionStore } from "./memorySessionStore";
import type { SessionStore } from "./SessionStore";

/**
 * Next.js bundles pages and API routes separately, and reloads modules during
 * development, so a variable of this module would exist several times.
 */
const shared = globalThis as { nextlabisSessions?: SessionStore };

/** The store of this server. Another kind of store is put in here. */
export function getSessionStore(): SessionStore {
  return (shared.nextlabisSessions ??= createMemorySessionStore());
}

/** Whether openBIS still accepts a token. */
async function isActive(server: OpenbisServer, token: string) {
  try {
    await fetchSessionUser({ ...server, token });
    return true;
  } catch (error) {
    if (error instanceof OpenbisError && error.category === "session")
      return false;
    throw error;
  }
}

/**
 * Signs a browser in with a new openBIS session, however the user got it: with
 * a password, or later with single sign-on. If the user is already signed in
 * elsewhere, the browser shares that openBIS session and the new one ends,
 * because openBIS allows only a few per user (decision 18).
 *
 * @returns The id for the cookie of the browser
 */
export async function startBrowserSession(
  server: OpenbisServer,
  newToken: string,
): Promise<string> {
  const store = getSessionStore();
  const { userId } = await fetchSessionUser({ ...server, token: newToken });
  const existing = await store.findByUser(userId);
  if (!existing) return store.add({ userId, token: newToken });

  if (await isActive(server, existing.token)) {
    await logout({ ...server, token: newToken });
    return store.add(existing);
  }
  // The other browsers have to sign in again themselves.
  await store.removeByToken(existing.token);
  return store.add({ userId, token: newToken });
}

/** Signs a browser out; the last one of a user also ends the openBIS session. */
export async function endBrowserSession(
  server: OpenbisServer,
  id: string,
): Promise<void> {
  const store = getSessionStore();
  const session = await store.get(id);
  if (!session) return;
  await store.remove(id);
  if (await store.findByUser(session.userId)) return;
  await logout({ ...server, token: session.token });
}
