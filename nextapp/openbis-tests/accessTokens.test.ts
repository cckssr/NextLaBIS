import { afterAll, beforeAll, expect, it } from "vitest";

import {
  fetchAccessTokens,
  sendNewAccessToken,
  sendTokenRevocation,
} from "@/lib/openbis/accessTokens";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import { fetchSessionUser, logout } from "@/lib/openbis/session";
import { connect, server, userId } from "./connection";
import { mayWrite } from "./testSpace";

const DAY = 86_400_000;
const name = `NLB token ${Date.now()}`;

let session: OpenbisSession;

beforeAll(async () => {
  session = await connect();
});

afterAll(() => logout(session));

it("loads the tokens without their secrets", async () => {
  const result = await fetchAccessTokens(session);
  expect(result.maxValidity).toBeGreaterThan(0);
  expect(JSON.stringify(result)).not.toContain("$pat-");
});

it.runIf(mayWrite)(
  "creates a token that works until it is revoked",
  async () => {
    const { maxValidity } = await fetchAccessTokens(session);
    const result = await sendNewAccessToken(session, {
      name,
      validTo: new Date(Date.now() + maxValidity + 10 * DAY),
    });
    if (!result.ok) throw new Error(result.formError);
    // openBIS makes it end earlier without an error.
    expect(new Date(result.validTo!).getTime()).toBeLessThan(
      Date.now() + maxValidity + DAY,
    );

    const find = async () =>
      (await fetchAccessTokens(session)).tokens.find((t) => t.name === name);
    expect(await find()).toMatchObject({ isOwn: true, lastUsed: null });

    const asProgram = { ...server, token: result.secret };
    expect((await fetchSessionUser(asProgram)).userId).toBe(userId);
    const used = await find();
    expect(used?.lastUsed).toBeInstanceOf(Date);

    expect(await sendTokenRevocation(session, used!.id)).toEqual({ ok: true });
    await expect(fetchSessionUser(asProgram)).rejects.toThrow();
    expect((await sendTokenRevocation(session, used!.id)).ok).toBe(false);
  },
);
