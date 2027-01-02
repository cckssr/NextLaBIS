import { runInSession } from "@/lib/auth/getSession";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import {
  sendGroupChanges,
  sendGroupDeletion,
  sendNewGroup,
  sendNewRole,
  sendNewUser,
  sendRoleDeletion,
  sendUserActivation,
  sendUserDeletion,
  toAccessFailure,
} from "@/lib/openbis/access";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import * as mocks from "./mockProvider";
import type { GroupChanges, NewRole } from "./model";

async function run(
  code: string,
  send: (session: OpenbisSession) => Promise<unknown>,
  mock: () => TypeChangeResult,
): Promise<TypeChangeResult> {
  if (!getOpenbisServer()) return mock();
  try {
    await runInSession(send);
    return { ok: true, code };
  } catch (error) {
    return toAccessFailure(error);
  }
}

export const createUser = (userId: string) =>
  run(
    userId,
    (session) => sendNewUser(session, userId),
    () => mocks.createUserMock(userId),
  );

export const setUserActive = (userId: string, isActive: boolean) =>
  run(
    userId,
    (session) => sendUserActivation(session, userId, isActive),
    () => mocks.setUserActiveMock(userId, isActive),
  );

export const deleteUser = (userId: string) =>
  run(
    userId,
    (session) => sendUserDeletion(session, userId),
    () => mocks.deleteUserMock(userId),
  );

/** openBIS stores the code of a group in capital letters. */
export const createGroup = (enteredCode: string, description: string) => {
  const code = enteredCode.toUpperCase();
  return run(
    code,
    (session) => sendNewGroup(session, code, description),
    () => mocks.createGroupMock(code, description),
  );
};

export const changeGroup = (code: string, changes: GroupChanges) =>
  run(
    code,
    (session) => sendGroupChanges(session, code, changes),
    () => mocks.changeGroupMock(code, changes),
  );

export const deleteGroup = (code: string) =>
  run(
    code,
    (session) => sendGroupDeletion(session, code),
    () => mocks.deleteGroupMock(code),
  );

/** @param replacedId The role it replaces */
export const assignRole = (role: NewRole, replacedId?: string) =>
  run(
    role.grantee.id,
    (session) => sendNewRole(session, role, replacedId),
    () => mocks.assignRoleMock(role, replacedId),
  );

export const removeRole = (id: string) =>
  run(
    id,
    (session) => sendRoleDeletion(session, id),
    () => mocks.removeRoleMock(id),
  );
