import { runInSession } from "@/lib/auth/getSession";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import {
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
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import * as mocks from "./mockProvider";
import type { GroupChanges, NewRole, NewUsers } from "./model";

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

/** The code of the result is the first user ID. */
export const createUsers = (users: NewUsers) =>
  run(
    users.userIds[0],
    (session) => sendNewUsers(session, users),
    () => mocks.createUsersMock(users),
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

/**
 * The code of the result is the id of the new role.
 *
 * @param replacedId The role it replaces
 */
export async function assignRole(
  role: NewRole,
  replacedId?: string,
): Promise<TypeChangeResult> {
  if (!getOpenbisServer()) return mocks.assignRoleMock(role, replacedId);
  try {
    return {
      ok: true,
      code: await runInSession((session) =>
        sendNewRole(session, role, replacedId),
      ),
    };
  } catch (error) {
    return toAccessFailure(error);
  }
}

export const removeRole = (id: string) =>
  run(
    id,
    (session) => sendRoleDeletion(session, id),
    () => mocks.removeRoleMock(id),
  );
