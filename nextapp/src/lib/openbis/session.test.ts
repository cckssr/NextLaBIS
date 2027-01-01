import { afterEach, expect, it, vi } from "vitest";

import { UnsupportedServerError } from "./OpenbisError";
import { login } from "./session";

const server = { baseUrl: "https://openbis.test" };

/** Answers each method with its result, and collects the methods called. */
function answer(results: Record<string, unknown>) {
  const methods: string[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    const { method } = JSON.parse(init.body) as { method: string };
    methods.push(method);
    return Response.json({ result: results[method] ?? null });
  });
  return methods;
}

const signIn = () => login(server, "jane.doe", "secret");

afterEach(() => vi.unstubAllGlobals());

it.each([
  [3, "20.10.13.1"],
  [7, "7.1.0"],
  [7, "SNAPSHOT"],
  [7, undefined],
])("signs in with API version %i and release %s", async (major, release) => {
  const methods = answer({
    getMajorVersion: major,
    login: "token",
    getServerInformation: { "openbis-version": release },
  });
  expect(await signIn()).toBe("token");
  expect(methods).not.toContain("logout");
});

it("does not send the password to an unsupported API version", async () => {
  const methods = answer({ getMajorVersion: 6, login: "token" });
  await expect(signIn()).rejects.toBeInstanceOf(UnsupportedServerError);
  expect(methods).toEqual(["getMajorVersion"]);
});

it("ends the session on an unsupported release", async () => {
  const methods = answer({
    getMajorVersion: 3,
    login: "token",
    getServerInformation: { "openbis-version": "19.06.5" },
  });
  await expect(signIn()).rejects.toThrow("this server has openBIS 19.06.5");
  expect(methods.at(-1)).toBe("logout");
});

it("returns null for a wrong password", async () => {
  answer({ getMajorVersion: 7 });
  expect(await signIn()).toBeNull();
});
