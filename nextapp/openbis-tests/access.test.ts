import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getRoleChoices, getRolesOf } from "@/lib/access/access";
import {
  fetchServerAccess,
  fetchSpaceAccess,
  sendGroupChanges,
  sendGroupDeletion,
  sendNewGroup,
  sendNewRole,
  sendNewUsers,
  sendRoleDeletion,
  sendUserActivation,
  sendUserDeletion,
  toAccessFailure,
} from "@/lib/openbis/access";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import { logout } from "@/lib/openbis/session";
import { connect, server, userId } from "./connection";
import { createTestSpace, mayWrite, type TestSpace } from "./testSpace";

const code = `NLB_GROUP_${Date.now()}`;
const group = { kind: "GROUP", id: code } as const;

let session: OpenbisSession;

beforeAll(async () => {
  session = await connect();
});

afterAll(() => logout(session));

const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (error: unknown) => toAccessFailure(error).formError,
  );

it("loads users, groups, and roles", async () => {
  const access = await fetchServerAccess(session);
  expect(access.currentUserId).toBe(userId);
  expect(access.users.map((user) => user.userId)).toContain(userId);
  const { majorVersion } = await getServerCapabilities(server);
  expect(access.losesRoles).toBe(majorVersion === 3);
});

describe.runIf(mayWrite)("changes", () => {
  let space: TestSpace;

  beforeAll(async () => {
    space = await createTestSpace(session, "ACCESS");
    await sendNewGroup(session, code, "Test of NextLaBIS");
  });

  afterAll(async () => {
    await sendGroupDeletion(session, code);
    await space.remove();
  });

  const load = async () => {
    const { groups, roles } = await fetchServerAccess(session);
    return {
      group: groups?.find((entry) => entry.code === code),
      roles: getRolesOf(roles ?? [], group),
    };
  };

  it("changes the members and the description of a group", async () => {
    await sendGroupChanges(session, code, { add: [userId], description: "" });
    const changed = (await load()).group;
    expect(changed?.members.map((member) => member.userId)).toEqual([userId]);
    expect(changed?.description).toBeUndefined();
    await sendGroupChanges(session, code, { remove: [userId] });
    expect((await load()).group?.members).toEqual([]);
  });

  it("puts users into a group who are in openBIS already", async () => {
    await sendNewUsers(session, { userIds: [userId], groupCode: code });
    // Once more, as from a list that somebody pastes again.
    await sendNewUsers(session, { userIds: [userId], groupCode: code });
    expect((await load()).group?.members).toHaveLength(1);
    await sendGroupChanges(session, code, { remove: [userId] });
  });

  it("gives, replaces, and removes roles", async () => {
    const scope = `/${space.code}`;
    await sendNewRole(session, { grantee: group, scope, role: "OBSERVER" });
    await sendNewRole(session, {
      grantee: group,
      scope: `${scope}/PROJECT`,
      role: "USER",
    });
    const before = (await load()).roles;
    expect(before).toMatchObject([
      { scope, role: "OBSERVER" },
      { scope: `${scope}/PROJECT`, role: "USER" },
    ]);

    const replace = (role: "ADMIN" | "OBSERVER") =>
      sendNewRole(session, { grantee: group, scope, role }, before[0].id);
    const newId = await replace("ADMIN");
    // The old role is gone, as if somebody else had removed it.
    expect(await failureOf(replace("OBSERVER"))).toMatch(/Somebody else/);
    const access = await fetchSpaceAccess(session, space.code);
    expect(access?.canManage).toBe(true);
    expect(access?.places).toEqual([scope, `${scope}/PROJECT`]);
    const changed = getRolesOf(access?.roles ?? [], group);
    expect(changed).toMatchObject([
      { id: newId, role: "ADMIN" },
      { role: "USER" },
    ]);

    expect(
      await failureOf(
        sendNewRole(session, { grantee: group, scope, role: "ADMIN" }),
      ),
    ).toMatch(/assigned there already/);
    for (const { id } of changed) await sendRoleDeletion(session, id);
    expect((await load()).roles).toEqual([]);
  });

  it("accepts every role the form offers for the whole server", async () => {
    for (const role of getRoleChoices("/"))
      await sendNewRole(session, { grantee: group, scope: "/", role });
    const { roles } = await load();
    expect(roles).toHaveLength(getRoleChoices("/").length);
    for (const { id } of roles) await sendRoleDeletion(session, id);
  });

  it("explains what openBIS refuses", async () => {
    expect(
      await failureOf(
        sendNewUsers(session, { userIds: [userId, "nobody1", "nobody2"] }),
      ),
    ).toMatch(/login service .* nobody1, nobody2\./);
    expect(await failureOf(sendNewGroup(session, code, ""))).toMatch(
      /group with this code/,
    );
    expect(await failureOf(sendUserActivation(session, userId, false))).toMatch(
      /not deactivate yourself/,
    );
    expect(await failureOf(sendUserDeletion(session, userId))).toMatch(
      /remove your own user/,
    );
    expect(
      await failureOf(
        sendNewRole(session, {
          grantee: { kind: "USER", id: "nobody" },
          scope: "/",
          role: "OBSERVER",
        }),
      ),
    ).toMatch(/does not have this user/);
  });
});
