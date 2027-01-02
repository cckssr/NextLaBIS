import { expect, it } from "vitest";

import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import {
  filterByText,
  filterUsers,
  getGroupsOf,
  getRoleChoices,
  getRolesIn,
  getRolesOf,
  isOwnRole,
  parseGroupChanges,
  parseNewRole,
  parseNewUsers,
} from "./access";
import {
  assignRoleMock,
  changeGroupMock,
  createGroupMock,
  createUsersMock,
  deleteUserMock,
  deleteGroupMock,
  getServerAccessMock,
  getSpaceAccessMock,
  removeRoleMock,
} from "./mockProvider";

it("never offers a role that locks the user out", () => {
  expect(getRoleChoices("/")).toEqual(["ADMIN", "OBSERVER", "ETL_SERVER"]);
  expect(getRoleChoices("/LAB")).toContain("ETL_SERVER");
  expect(getRoleChoices("/LAB/XRD")).not.toContain("ETL_SERVER");
});

it("accepts only roles that exist for the scope", () => {
  const grantee = { kind: "USER", id: "jane.doe" };
  const role = { grantee, scope: "/LAB/XRD", role: "USER" };
  expect(parseNewRole(role)).toEqual(role);
  for (const body of [
    null,
    { ...role, scope: "/" },
    { ...role, scope: "LAB" },
    { ...role, scope: "/LAB/XRD/MORE" },
    { ...role, role: "DISABLED" },
    { ...role, grantee: { kind: "USER", id: " " } },
    { ...role, grantee: { kind: "OTHER", id: "jane.doe" } },
  ])
    expect(parseNewRole(body)).toBeNull();
});

it("accepts only changes of a group", () => {
  expect(parseGroupChanges({ add: ["jane.doe"] })).toEqual({
    add: ["jane.doe"],
  });
  for (const body of [null, { description: 1 }, { add: "a" }, { remove: [1] }])
    expect(parseGroupChanges(body)).toBeNull();
});

it("finds the roles and groups of a user, and the roles in a space", () => {
  expect(getGroupsOf(mockGroups, "jane.doe").map(({ code }) => code)).toEqual([
    "MAGNETISM",
  ]);
  expect(getRolesOf(mockRoles, { kind: "USER", id: "jane.doe" })).toHaveLength(
    1,
  );
  expect(getRolesOf(mockRoles, { kind: "GROUP", id: "jane.doe" })).toEqual([]);
  expect(getRolesIn(mockRoles, "SPACE_ONE")).toHaveLength(4);
  expect(getRolesIn(mockRoles, "SPACE")).toEqual([]);
});

it("knows which roles a user has alone or through a group", () => {
  const own = (userId?: string) =>
    mockRoles
      .filter((role) => isOwnRole(role, userId, mockGroups))
      .map(({ id }) => id);
  expect(own("jane.doe")).toEqual(["3", "4"]);
  expect(own("john.doe")).toEqual(["3"]);
  expect(own(undefined)).toEqual([]);
});

it("finds the users who cannot sign in", () => {
  const access = { users: mockUsers, groups: mockGroups, roles: mockRoles };
  const find = (filter: Parameters<typeof filterUsers>[1]) =>
    filterUsers(access, filter).map(({ userId }) => userId);
  expect(find("all")).toHaveLength(mockUsers.length);
  expect(find("active")).toHaveLength(mockUsers.length - 1);
  expect(find("inactive")).toEqual(["david.brown"]);
  expect(find("withoutRole")).toEqual(["david.brown"]);
});

it("reads a pasted list of users", () => {
  expect(parseNewUsers({ userIds: ["a", "b, c\n a"] })).toEqual({
    userIds: ["a", "b", "c"],
  });
  for (const body of [null, {}, { userIds: [] }, { userIds: ["a", 1] }])
    expect(parseNewUsers(body)).toBeNull();
});

it("finds entries by every word", () => {
  const texts = ["Jane Doe", "John Doe"];
  expect(filterByText(texts, "doe jo", (text) => text)).toEqual(["John Doe"]);
  expect(filterByText(texts, " ", (text) => text)).toEqual(texts);
});

it("keeps changes of the mock data", () => {
  expect(createGroupMock("OPTICS", "")).toMatchObject({ ok: true });
  expect(createGroupMock("OPTICS", "").ok).toBe(false);
  createUsersMock({ userIds: ["emma", "jane.doe"], groupCode: "OPTICS" });
  expect(getServerAccessMock().users).toHaveLength(mockUsers.length + 1);
  deleteUserMock("emma");
  changeGroupMock("OPTICS", { remove: ["jane.doe"] });
  changeGroupMock("OPTICS", { add: ["bob.smith"], description: "Lasers" });
  expect(changeGroupMock("OPTICS", { add: ["nobody"] }).ok).toBe(false);

  const grantee = { kind: "GROUP", id: "OPTICS" } as const;
  const scope = "/SPACE_ONE";
  const find = () => getRolesOf(getSpaceAccessMock("SPACE_ONE").roles, grantee);
  assignRoleMock({ grantee, scope, role: "USER" });
  expect(assignRoleMock({ grantee, scope, role: "USER" }).ok).toBe(false);
  const { id } = find()[0];
  assignRoleMock({ grantee, scope, role: "ADMIN" }, id);
  // Somebody else has removed the role that this one should replace.
  expect(assignRoleMock({ grantee, scope, role: "USER" }, id).ok).toBe(false);
  expect(find().map(({ role }) => role)).toEqual(["ADMIN"]);
  removeRoleMock(find()[0].id);
  expect(find()).toEqual([]);

  const { groups } = getServerAccessMock();
  expect(groups?.find(({ code }) => code === "OPTICS")).toMatchObject({
    description: "Lasers",
    members: [{ userId: "bob.smith" }],
  });
  deleteGroupMock("OPTICS");
  expect(getServerAccessMock().groups).toHaveLength(mockGroups.length);
});
