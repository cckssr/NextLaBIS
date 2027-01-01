import { afterEach, expect, it, vi } from "vitest";

import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import { canCreateSpaces, fetchSpaceRoles } from "./fetchSpaceRoles";

const session = { baseUrl: "https://openbis.test", token: "token" };

const me = { "@id": 1, userId: "me" };
const inSpace = (role: string, code: string, owner: object) => ({
  role,
  roleLevel: "SPACE",
  space: { code },
  user: null,
  authorizationGroup: null,
  ...owner,
});
const onServer = (role: string, owner: object) => ({
  ...inSpace(role, "", owner),
  roleLevel: "INSTANCE",
  space: null,
});
const mine = { user: me };
const other = { user: { userId: "other" } };
const myGroup = { authorizationGroup: { users: [{ userId: "other" }, me] } };
const otherGroup = { authorizationGroup: { users: [{ userId: "other" }] } };

/** The role in the space "A" with these assignments. */
async function roleInA(...objects: object[]) {
  vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) =>
    Response.json({
      result: body.includes("getSessionInformation")
        ? { person: me }
        : { objects, totalCount: objects.length },
    }),
  );
  return (await fetchSpaceRoles(session))("A");
}

afterEach(() => vi.unstubAllGlobals());

it("takes the role with the most rights, also of a group", async () => {
  expect(
    await roleInA(
      inSpace("OBSERVER", "A", mine),
      inSpace("POWER_USER", "A", myGroup),
      inSpace("ADMIN", "B", mine),
    ),
  ).toBe("POWER_USER");
});

it("applies a role for the whole server to every space", async () => {
  expect(
    await roleInA(onServer("ADMIN", mine), inSpace("USER", "A", mine)),
  ).toBe("ADMIN");
});

it("ignores the roles of others", async () => {
  expect(
    await roleInA(
      onServer("ADMIN", other),
      inSpace("ADMIN", "A", otherGroup),
      inSpace("USER", "A", mine),
    ),
  ).toBe("USER");
});

it("knows no role for a space of which only a project is open", async () => {
  const project = { ...onServer("ADMIN", mine), roleLevel: "PROJECT" };
  expect(await roleInA(project)).toBeUndefined();
});

it("knows no role if openBIS hides them, and passes on other errors", async () => {
  const answerWith = (message: string) =>
    vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) =>
      Response.json(
        body.includes("getSessionInformation")
          ? { result: { person: me } }
          : { error: { message } },
      ),
    );
  answerWith(
    "Authorization failure: ERROR: \"None of method roles '[SPACE_ADMIN]' could be found in roles of user 'me'.\".",
  );
  expect((await fetchSpaceRoles(session))("A")).toBeUndefined();
  answerWith("Something else");
  await expect(fetchSpaceRoles(session)).rejects.toThrow("Something else");
});

it("lets administrators of a space or the server create spaces", () => {
  const can = (
    role: OpenbisRole,
    roleLevel: "INSTANCE" | "SPACE" | "PROJECT",
  ) => canCreateSpaces([{ role, roleLevel, spaceCode: null }]);
  expect(can("ADMIN", "INSTANCE")).toBe(true);
  expect(can("ADMIN", "SPACE")).toBe(true);
  expect(can("ADMIN", "PROJECT")).toBe(false);
  expect(can("POWER_USER", "SPACE")).toBe(false);
  expect(canCreateSpaces([])).toBe(false);
});
