// Mock data provider for users, groups, and roles
// Without an openBIS server, changes last until the server restarts

import { commonUsers } from "@/lib/mocks/commonUsers";
import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { getMockProjects, getMockSpaces } from "@/lib/mocks/mockEntities";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { formatUserName } from "@/lib/utils/userFunctions";
import { getRolesIn, ROLE_GONE, toScopeCodes } from "./access";
import type {
  GroupChanges,
  NewRole,
  NewUsers,
  RoleEntry,
  ServerAccess,
  SpaceAccess,
  UserAccount,
  UserGroup,
} from "./model";

interface MockAccess {
  users: UserAccount[];
  groups: UserGroup[];
  roles: RoleEntry[];
}

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockAccess?: MockAccess;
};

const load = (): MockAccess =>
  (holder.mockAccess ??= {
    users: [...mockUsers],
    groups: [...mockGroups],
    roles: [...mockRoles],
  });

const refuse = (formError: string): TypeChangeResult => ({
  ok: false,
  formError,
});

const getPlaces = () =>
  [
    ...getMockSpaces().map(({ code }) => `/${code}`),
    ...getMockProjects().map(({ identifier }) => String(identifier)),
  ].sort((a, b) => a.localeCompare(b));

/** See `getServerAccess`. */
export const getServerAccessMock = (): ServerAccess => ({
  ...load(),
  canManage: true,
  places: getPlaces(),
  currentUserId: commonUsers.mariaGarcia.userId,
  losesRoles: false,
});

/** See `getSpaceAccess`. */
export const getSpaceAccessMock = (spaceCode: string): SpaceAccess => ({
  roles: getRolesIn(load().roles, spaceCode),
  canManage: true,
  choices: load(),
  currentUserId: commonUsers.mariaGarcia.userId,
  places: getPlaces().filter((place) => toScopeCodes(place)[0] === spaceCode),
});

/** See `createUsers`. */
export function createUsersMock({
  userIds,
  groupCode,
}: NewUsers): TypeChangeResult {
  const access = load();
  const added = userIds.filter(
    (id) => !access.users.some(({ userId }) => userId === id),
  );
  access.users = [
    ...access.users,
    ...added.map((userId) => ({
      userId,
      isActive: true,
      registrationDate: new Date(),
    })),
  ].sort((a, b) => a.userId.localeCompare(b.userId));
  if (groupCode) changeGroupMock(groupCode, { add: userIds });
  return { ok: true, code: userIds[0] };
}

/** See `setUserActive`. */
export function setUserActiveMock(
  userId: string,
  isActive: boolean,
): TypeChangeResult {
  const access = load();
  access.users = access.users.map((user) =>
    user.userId === userId ? { ...user, isActive } : user,
  );
  return { ok: true, code: userId };
}

/** See `deleteUser`. Those of the other mocks have created something there. */
export function deleteUserMock(userId: string): TypeChangeResult {
  if (mockUsers.some((user) => user.userId === userId))
    return refuse(
      "This user has created something in openBIS, so the account has to stay. Deactivate it instead.",
    );
  const access = load();
  access.users = access.users.filter((user) => user.userId !== userId);
  access.roles = access.roles.filter(({ grantee }) => grantee.id !== userId);
  access.groups = access.groups.map((group) => ({
    ...group,
    members: group.members.filter((member) => member.userId !== userId),
  }));
  return { ok: true, code: userId };
}

/** See `createGroup`. */
export function createGroupMock(
  code: string,
  description: string,
): TypeChangeResult {
  const access = load();
  if (access.groups.some((group) => group.code === code))
    return refuse("There is a group with this code already.");
  access.groups = [
    ...access.groups,
    { code, description: description || undefined, members: [] },
  ].sort((a, b) => a.code.localeCompare(b.code));
  return { ok: true, code };
}

/** See `changeGroup`. */
export function changeGroupMock(
  code: string,
  { description, add = [], remove = [] }: GroupChanges,
): TypeChangeResult {
  const access = load();
  const added = access.users.filter(({ userId }) => add.includes(userId));
  if (added.length < add.length)
    return refuse(
      "openBIS does not have this user. An administrator of the server can add users.",
    );
  access.groups = access.groups.map((group) =>
    group.code === code
      ? {
          ...group,
          description:
            description === undefined
              ? group.description
              : description || undefined,
          members: [
            ...group.members.filter(
              ({ userId }) => !remove.includes(userId) && !add.includes(userId),
            ),
            ...added,
          ],
        }
      : group,
  );
  return { ok: true, code };
}

/** See `deleteGroup`. */
export function deleteGroupMock(code: string): TypeChangeResult {
  const access = load();
  access.groups = access.groups.filter((group) => group.code !== code);
  access.roles = access.roles.filter(
    ({ grantee }) => grantee.kind !== "GROUP" || grantee.id !== code,
  );
  return { ok: true, code };
}

/** See `assignRole`. */
export function assignRoleMock(
  { grantee, scope, role }: NewRole,
  replacedId?: string,
): TypeChangeResult {
  const access = load();
  const user = access.users.find(({ userId }) => userId === grantee.id);
  if (grantee.kind === "USER" && !user)
    return refuse(
      "openBIS does not have this user. An administrator of the server can add users.",
    );
  if (
    replacedId !== undefined &&
    !access.roles.some(({ id }) => id === replacedId)
  )
    return refuse(ROLE_GONE);
  const others = access.roles.filter(({ id }) => id !== replacedId);
  const id = crypto.randomUUID();
  if (
    others.some(
      (entry) =>
        entry.scope === scope &&
        entry.role === role &&
        entry.grantee.kind === grantee.kind &&
        entry.grantee.id === grantee.id,
    )
  )
    return refuse("This role has been assigned there already.");
  access.roles = [
    ...others,
    {
      id,
      grantee,
      granteeName: grantee.kind === "USER" ? formatUserName(user) : grantee.id,
      scope,
      role,
    },
  ].sort(
    (a, b) =>
      a.scope.localeCompare(b.scope) ||
      a.granteeName.localeCompare(b.granteeName),
  );
  return { ok: true, code: id };
}

/** See `removeRole`. */
export function removeRoleMock(id: string): TypeChangeResult {
  const access = load();
  access.roles = access.roles.filter((role) => role.id !== id);
  return { ok: true, code: id };
}
