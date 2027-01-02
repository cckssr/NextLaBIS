import { beforeEach, expect, it } from "vitest";

import { setMockTypeGroups } from "@/lib/mocks/mockTypeGroups";
import {
  changeGroupsOfType,
  changeTypeGroup,
  createTypeGroup,
} from "./changeTypeGroups";
import {
  getLock,
  parseTypeGroup,
  parseTypeGroupChange,
  toMembershipChange,
} from "./typeGroups";
import { getTypeGroupsMock } from "./typeGroupsMock";

beforeEach(() =>
  setMockTypeGroups([
    { code: "A", typeCodes: ["XRD"] },
    { code: "B", typeCodes: [] },
  ]),
);

it("sends only what differs", () => {
  expect(toMembershipChange(["A", "B"], ["B", "C"])).toEqual({
    added: ["C"],
    removed: ["A"],
  });
});

it("locks groups that openBIS cannot find or change", () => {
  expect(getLock("A_1", false)).toBeUndefined();
  expect(getLock("a_1", false)).toBe("lowerCase");
  expect(getLock("A", true)).toBe("internal");
});

it("creates a group in upper case, but not twice", async () => {
  const group = { code: " new ", typeCodes: ["XRD"] };
  expect(await createTypeGroup(group)).toEqual({ ok: true, code: "NEW" });
  expect(await createTypeGroup(group)).toMatchObject({ ok: false });
  expect(await createTypeGroup({ code: "A B", typeCodes: [] })).toMatchObject({
    ok: false,
    fieldErrors: { code: expect.any(String) },
  });
});

it("changes code and types at once, and keeps types of others", async () => {
  const change = { code: "C", added: ["ENTRY"], removed: [] };
  expect(await changeTypeGroup("A", change)).toEqual({ ok: true, code: "C" });
  expect(getTypeGroupsMock()).toEqual([
    { code: "B", typeCodes: [] },
    { code: "C", typeCodes: ["ENTRY", "XRD"] },
  ]);
  expect(await changeTypeGroup("B", { ...change, added: [] })).toMatchObject({
    fieldErrors: { code: "This code is taken already" },
  });
});

it("moves a type from one group to another", async () => {
  await changeGroupsOfType("XRD", { added: ["B"], removed: ["A"] });
  expect(getTypeGroupsMock()).toEqual([
    { code: "A", typeCodes: [] },
    { code: "B", typeCodes: ["XRD"] },
  ]);
});

it("refuses a body of another form", () => {
  expect(parseTypeGroup({ code: "A", typeCodes: [1] })).toBeNull();
  expect(parseTypeGroupChange({ added: [], code: 1, removed: [] })).toBeNull();
  expect(parseTypeGroupChange({ added: ["A"] })).toBeNull();
});
