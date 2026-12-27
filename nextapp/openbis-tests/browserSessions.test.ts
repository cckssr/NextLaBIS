import { expect, it } from "vitest";

import {
  endBrowserSession,
  getSessionStore,
  startBrowserSession,
} from "@/lib/auth/browserSessions";
import { fetchSessionUser } from "@/lib/openbis/session";
import { categoryOf, connect, server, userId } from "./connection";

it("shares one openBIS session between two browsers", async () => {
  const [first, second] = [await connect(), await connect()];
  const user = await fetchSessionUser(first);
  expect(user.userId.toLowerCase()).toBe(userId.toLowerCase());

  const firstBrowser = await startBrowserSession(server, first.token);
  const secondBrowser = await startBrowserSession(server, second.token);
  const shared = await getSessionStore().get(secondBrowser);
  expect(shared).toEqual({ userId: user.userId, token: first.token });
  expect(await categoryOf(fetchSessionUser(second))).toBe("session");

  await endBrowserSession(server, firstBrowser);
  expect(await categoryOf(fetchSessionUser(first))).toBe("no error");
  await endBrowserSession(server, secondBrowser);
  expect(await categoryOf(fetchSessionUser(first))).toBe("session");
});
