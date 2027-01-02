// Mock data provider for the groups of object types
// This will be replaced with real openBIS API calls in Phase 2

import {
  getMockTypeGroups,
  setMockTypeGroups,
} from "@/lib/mocks/mockTypeGroups";
import {
  withMembershipChange,
  type MembershipChange,
  type TypeGroupChange,
  type TypeGroupSettings,
} from "./typeGroups";
import type { TypeChangeResult } from "./typeSettings";

export const getTypeGroupsMock = getMockTypeGroups;

const TAKEN: TypeChangeResult = {
  ok: false,
  fieldErrors: { code: "This code is taken already" },
};

const exists = (code: string) =>
  getMockTypeGroups().some((group) => group.code === code);

export function createTypeGroupMock(
  settings: TypeGroupSettings,
): TypeChangeResult {
  if (exists(settings.code)) return TAKEN;
  setMockTypeGroups([...getMockTypeGroups(), settings]);
  return { ok: true, code: settings.code };
}

export function changeTypeGroupMock(
  group: string,
  { code = group, ...members }: TypeGroupChange,
): TypeChangeResult {
  if (code !== group && exists(code)) return TAKEN;
  setMockTypeGroups(
    getMockTypeGroups().map((each) =>
      each.code === group
        ? { code, typeCodes: withMembershipChange(each.typeCodes, members) }
        : each,
    ),
  );
  return { ok: true, code };
}

export function changeGroupsOfTypeMock(
  typeCode: string,
  { added, removed }: MembershipChange,
): TypeChangeResult {
  setMockTypeGroups(
    getMockTypeGroups().map((group) => ({
      ...group,
      typeCodes: withMembershipChange(group.typeCodes, {
        added: added.includes(group.code) ? [typeCode] : [],
        removed: removed.includes(group.code) ? [typeCode] : [],
      }),
    })),
  );
  return { ok: true, code: typeCode };
}

export function deleteTypeGroupMock(code: string): TypeChangeResult {
  setMockTypeGroups(getMockTypeGroups().filter((group) => group.code !== code));
  return { ok: true, code };
}
