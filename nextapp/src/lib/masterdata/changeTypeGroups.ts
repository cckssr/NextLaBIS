/**
 * Creating, changing, and deleting groups of object types. The rules of
 * `changeTypes.ts` hold here, too.
 */
import {
  sendGroupsOfType,
  sendNewTypeGroup,
  sendTypeGroupChange,
  sendTypeGroupDeletion,
} from "@/lib/openbis/typeGroups";
import { runTypeChange } from "./changeTypes";
import {
  checkTypeGroup,
  cleanTypeGroup,
  type MembershipChange,
  type TypeGroupChange,
  type TypeGroupSettings,
} from "./typeGroups";
import {
  changeGroupsOfTypeMock,
  changeTypeGroupMock,
  createTypeGroupMock,
  deleteTypeGroupMock,
} from "./typeGroupsMock";
import type { TypeChangeResult } from "./typeSettings";

export async function createTypeGroup(
  input: TypeGroupSettings,
): Promise<TypeChangeResult> {
  const settings = cleanTypeGroup(input);
  const fieldErrors = checkTypeGroup(settings);
  if (fieldErrors.code) return { ok: false, fieldErrors };
  return runTypeChange(
    settings.code,
    (session) => sendNewTypeGroup(session, settings),
    () => createTypeGroupMock(settings),
  );
}

export async function changeTypeGroup(
  group: string,
  input: TypeGroupChange,
): Promise<TypeChangeResult> {
  const { code } = cleanTypeGroup({
    code: input.code ?? group,
    typeCodes: [],
  });
  // An old code can have signs that a new one must not have.
  const fieldErrors =
    code === group ? {} : checkTypeGroup({ code, typeCodes: [] });
  if (fieldErrors.code) return { ok: false, fieldErrors };
  const change = { ...input, code };
  return runTypeChange(
    code,
    (session) => sendTypeGroupChange(session, group, change),
    () => changeTypeGroupMock(group, change),
  );
}

export const changeGroupsOfType = (
  typeCode: string,
  change: MembershipChange,
) =>
  runTypeChange(
    typeCode,
    (session) => sendGroupsOfType(session, typeCode, change),
    () => changeGroupsOfTypeMock(typeCode, change),
  );

export const deleteTypeGroup = (code: string) =>
  runTypeChange(
    code,
    (session) => sendTypeGroupDeletion(session, code),
    () => deleteTypeGroupMock(code),
  );
