import { randomBytes } from "node:crypto";

import type { BrowserSession, SessionStore } from "./SessionStore";

/** As the default of openBIS for its own sessions. */
const MAX_IDLE_MS = 12 * 60 * 60 * 1000;

/** Keeps the sessions until the server restarts. For a single server process. */
export function createMemorySessionStore(): SessionStore {
  const entries = new Map<string, BrowserSession & { lastUsed: number }>();

  /** Browsers that never sign out would otherwise add up. */
  const removeIdle = () => {
    const oldest = Date.now() - MAX_IDLE_MS;
    for (const [id, { lastUsed }] of entries)
      if (lastUsed < oldest) entries.delete(id);
  };

  return {
    async add({ userId, token }) {
      const id = randomBytes(32).toString("base64url");
      entries.set(id, { userId, token, lastUsed: Date.now() });
      return id;
    },
    async get(id) {
      removeIdle();
      const entry = entries.get(id);
      if (!entry) return null;
      entry.lastUsed = Date.now();
      return { userId: entry.userId, token: entry.token };
    },
    async findByUser(userId) {
      removeIdle();
      for (const entry of entries.values())
        if (entry.userId === userId) return { userId, token: entry.token };
      return null;
    },
    async remove(id) {
      entries.delete(id);
    },
    async removeByToken(token) {
      for (const [id, entry] of entries)
        if (entry.token === token) entries.delete(id);
    },
  };
}
