import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import type {
  AssignableRole,
  Grantee,
  GroupChanges,
  NewRole,
  NewUsers,
  RoleEntry,
  RoleScope,
  ServerAccess,
  UserAccount,
  UserGroup,
} from "./model";

export const USERS_HREF = "/settings/users";
export const GROUPS_HREF = "/settings/groups";
export const ROLES_HREF = "/settings/roles";

export const userHref = (userId: string) =>
  `${USERS_HREF}/${encodeURIComponent(userId)}`;
export const groupHref = (code: string) =>
  `${GROUPS_HREF}/${encodeURIComponent(code)}`;
export const granteeHref = ({ kind, id }: Grantee) =>
  kind === "USER" ? userHref(id) : groupHref(id);

/** Refusal to replace a role that somebody has removed. */
export const ROLE_GONE =
  "Somebody else has removed this role. Load the page again.";

/** Scope of a role for the whole server. */
export const SERVER_SCOPE: RoleScope = "/";

/** The parts of a scope, e.g. `["LAB", "XRD"]` of `/LAB/XRD`. */
export const toScopeCodes = (scope: RoleScope) =>
  scope.split("/").filter(Boolean);

export const formatScope = (scope: RoleScope) =>
  scope === SERVER_SCOPE ? "Whole server" : scope;

export const ROLE_LABELS: Record<OpenbisRole, string> = {
  ADMIN: "Administrator",
  POWER_USER: "Power user",
  USER: "User",
  OBSERVER: "Observer",
  ETL_SERVER: "Data store",
  DISABLED: "Disabled",
};

/**
 * Most important rights of each role, from the
 * [openBIS documentation](https://openbis.readthedocs.io/en/7.x/user-documentation/general-admin-users/admins-documentation/user-registration.html).
 */
export const ROLE_RIGHTS: Record<OpenbisRole, string> = {
  ADMIN: "Can do everything, including deleting and assigning roles.",
  POWER_USER:
    "Can do what a user can, create projects, and delete projects, collections, objects, and datasets.",
  USER: "Can view everything, create and edit collections and objects, and edit projects. Cannot delete.",
  OBSERVER:
    "Can view everything and download datasets. Cannot change anything.",
  ETL_SERVER: "Technical role of data stores.",
  DISABLED: "No access.",
};

/**
 * Roles to choose from. openBIS accepts `USER` and `POWER_USER` for the whole
 * server as well, but then the user can no longer sign in.
 */
export function getRoleChoices(scope: RoleScope): AssignableRole[] {
  if (scope === SERVER_SCOPE) return ["ADMIN", "OBSERVER", "ETL_SERVER"];
  const roles: AssignableRole[] = ["ADMIN", "POWER_USER", "USER", "OBSERVER"];
  return toScopeCodes(scope).length === 1 ? [...roles, "ETL_SERVER"] : roles;
}

const isSame = (a: Grantee, b: Grantee) => a.kind === b.kind && a.id === b.id;

export const getRolesOf = (roles: readonly RoleEntry[], grantee: Grantee) =>
  roles.filter((role) => isSame(role.grantee, grantee));

export const getGroupsOf = (groups: readonly UserGroup[], userId: string) =>
  groups.filter(({ members }) => members.some((m) => m.userId === userId));

/** Whether the user has the role, alone or through a group. */
export const isOwnRole = (
  { grantee }: RoleEntry,
  userId: string | undefined,
  groups: readonly UserGroup[] | null,
) =>
  userId !== undefined &&
  (grantee.kind === "USER"
    ? grantee.id === userId
    : getGroupsOf(groups ?? [], userId).some(
        ({ code }) => code === grantee.id,
      ));

/** Which users a list shows. */
export type UserFilter = "all" | "active" | "inactive" | "withoutRole";

/** The users who pass the filter. Without a role, nobody can sign in. */
export function filterUsers(
  { users, groups, roles }: Pick<ServerAccess, "users" | "groups" | "roles">,
  filter: UserFilter,
): UserAccount[] {
  if (filter === "all") return users;
  if (filter !== "withoutRole")
    return users.filter(({ isActive }) => isActive === (filter === "active"));
  const withRole = new Set(
    (roles ?? []).map(({ grantee }) => `${grantee.kind} ${grantee.id}`),
  );
  for (const { code, members } of groups ?? [])
    if (withRole.has(`GROUP ${code}`))
      for (const { userId } of members) withRole.add(`USER ${userId}`);
  return users.filter(({ userId }) => !withRole.has(`USER ${userId}`));
}

/** The user IDs in a pasted text: one per line, or separated by commas. */
export const splitUserIds = (text: string): string[] => [
  ...new Set(text.split(/[\s,;]+/).filter(Boolean)),
];

/** Roles for the space and for its projects. */
export const getRolesIn = (roles: readonly RoleEntry[], spaceCode: string) =>
  roles.filter(({ scope }) => toScopeCodes(scope)[0] === spaceCode);

/** The entries in which every typed word occurs. */
export function filterByText<T>(
  entries: readonly T[],
  search: string,
  toText: (entry: T) => string,
): T[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    const text = toText(entry).toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

/** The body of a request, or `null` if it is not a role anybody can get. */
export function parseNewRole(body: unknown): NewRole | null {
  if (!isRecord(body) || !isRecord(body.grantee)) return null;
  const { kind, id } = body.grantee;
  const { scope } = body;
  if ((kind !== "USER" && kind !== "GROUP") || !isText(id)) return null;
  if (typeof scope !== "string" || !/^\/([\w.-]+(\/[\w.-]+)?)?$/.test(scope))
    return null;
  const role = getRoleChoices(scope).find((choice) => choice === body.role);
  return role ? { grantee: { kind, id: id.trim() }, scope, role } : null;
}

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isText);

/** The body of a request, or `null` if it names no users. */
export function parseNewUsers(body: unknown): NewUsers | null {
  if (!isRecord(body)) return null;
  const { userIds, groupCode } = body;
  if (!isTextList(userIds) || userIds.length === 0) return null;
  if (groupCode !== undefined && !isText(groupCode)) return null;
  return { userIds: splitUserIds(userIds.join("\n")), groupCode };
}

/** The body of a request, or `null` if it contains no changes of a group. */
export function parseGroupChanges(body: unknown): GroupChanges | null {
  if (!isRecord(body)) return null;
  const { description, add, remove } = body;
  if (description !== undefined && typeof description !== "string") return null;
  if (add !== undefined && !isTextList(add)) return null;
  if (remove !== undefined && !isTextList(remove)) return null;
  return { description, add, remove };
}

/** The text of a request under this key, or `null`. */
export const parseText = (body: unknown, key: string): string | null => {
  const value = isRecord(body) ? body[key] : undefined;
  return isText(value) ? value.trim() : null;
};
