import { expect, it } from "vitest";

import { mockGroups, mockRoles } from "@/lib/mocks/mockAccess";
import {
  filterByText,
  getGroupsOf,
  getRoleChoices,
  getRolesIn,
  getRolesOf,
  parseGroupChanges,
  parseNewRole,
} from "./access";
import {
  assignRoleMock,
  changeGroupMock,
  createGroupMock,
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

it("finds entries by every word", () => {
  const texts = ["Jane Doe", "John Doe"];
  expect(filterByText(texts, "doe jo", (text) => text)).toEqual(["John Doe"]);
  expect(filterByText(texts, " ", (text) => text)).toEqual(texts);
});

it("keeps changes of the mock data", () => {
  expect(createGroupMock("OPTICS", "")).toMatchObject({ ok: true });
  expect(createGroupMock("OPTICS", "").ok).toBe(false);
  changeGroupMock("OPTICS", { add: ["bob.smith"], description: "Lasers" });
  expect(changeGroupMock("OPTICS", { add: ["nobody"] }).ok).toBe(false);

  const grantee = { kind: "GROUP", id: "OPTICS" } as const;
  const scope = "/SPACE_ONE";
  const find = () => getRolesOf(getSpaceAccessMock("SPACE_ONE").roles, grantee);
  assignRoleMock({ grantee, scope, role: "USER" });
  expect(assignRoleMock({ grantee, scope, role: "USER" }).ok).toBe(false);
  assignRoleMock({ grantee, scope, role: "ADMIN" }, find()[0].id);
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
