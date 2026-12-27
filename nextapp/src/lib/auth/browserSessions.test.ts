import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import {
  endBrowserSession,
  getSessionStore,
  startBrowserSession,
} from "./browserSessions";

const server = { baseUrl: "https://openbis.test" };

/** Sessions openBIS knows: user by token. */
const active = new Map<string, string>();

vi.mock("@/lib/openbis/session", () => ({
  fetchSessionUser: async ({ token }: OpenbisSession) => {
    if (token === "down") throw new OpenbisError("server", "no answer");
    const userId = active.get(token);
    if (!userId) throw new OpenbisError("session", "ended");
    return { userId };
  },
  logout: async ({ token }: OpenbisSession) => void active.delete(token),
}));

beforeEach(() => {
  active.clear();
  active.set("ada-1", "ada").set("ada-2", "ada").set("bob-1", "bob");
  delete (globalThis as { nextlabisSessions?: unknown }).nextlabisSessions;
});
afterEach(() => void vi.useRealTimers());

const tokenOf = async (id: string) => (await getSessionStore().get(id))?.token;

it("shares one openBIS session between the browsers of a user", async () => {
  const first = await startBrowserSession(server, "ada-1");
  const second = await startBrowserSession(server, "ada-2");
  const other = await startBrowserSession(server, "bob-1");
  expect(first).not.toBe(second);
  expect(await tokenOf(second)).toBe("ada-1");
  expect(await tokenOf(other)).toBe("bob-1");
  expect([...active.keys()]).toEqual(["ada-1", "bob-1"]);
});

it("ends the openBIS session with the last browser", async () => {
  const first = await startBrowserSession(server, "ada-1");
  const second = await startBrowserSession(server, "ada-2");
  await endBrowserSession(server, first);
  expect(await tokenOf(first)).toBeUndefined();
  expect(active.has("ada-1")).toBe(true);
  await endBrowserSession(server, second);
  expect(active.has("ada-1")).toBe(false);
  await expect(endBrowserSession(server, second)).resolves.toBeUndefined();
});

it("does not sign other browsers in again after the session has ended", async () => {
  const first = await startBrowserSession(server, "ada-1");
  active.delete("ada-1");
  const second = await startBrowserSession(server, "ada-2");
  expect(await tokenOf(first)).toBeUndefined();
  expect(await tokenOf(second)).toBe("ada-2");
});

it("keeps the sessions if openBIS does not answer", async () => {
  const id = await getSessionStore().add({ userId: "ada", token: "down" });
  await expect(startBrowserSession(server, "ada-2")).rejects.toMatchObject({
    category: "server",
  });
  expect(await tokenOf(id)).toBe("down");
});

it("forgets a browser that was not used for twelve hours", async () => {
  vi.useFakeTimers();
  const id = await startBrowserSession(server, "ada-1");
  vi.advanceTimersByTime(11 * 60 * 60 * 1000);
  expect(await tokenOf(id)).toBe("ada-1");
  vi.advanceTimersByTime(11 * 60 * 60 * 1000);
  expect(await tokenOf(id)).toBe("ada-1");
  vi.advanceTimersByTime(13 * 60 * 60 * 1000);
  expect(await tokenOf(id)).toBeUndefined();
});
