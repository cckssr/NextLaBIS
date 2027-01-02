import type { OpenbisRole, PersonRef } from "@/lib/model/OpenBISModel";

/** `DISABLED` exists in openBIS, but nobody can get it. */
export type AssignableRole = Exclude<OpenbisRole, "DISABLED">;

/** Who has a role. */
export interface Grantee {
  kind: "USER" | "GROUP";
  /** Login name of a user, code of a group. */
  id: string;
}

/** What a role applies to: `/` is the whole server, `/LAB` a space, `/LAB/XRD` a project. */
export type RoleScope = string;

export interface NewRole {
  grantee: Grantee;
  scope: RoleScope;
  role: AssignableRole;
}

export interface RoleEntry extends Omit<NewRole, "role"> {
  id: string;
  /** Full name of the user, or the code of the group. */
  granteeName: string;
  role: OpenbisRole;
}

export interface UserAccount extends PersonRef {
  /** Inactive users cannot sign in. */
  isActive: boolean;
  registrationDate?: Date;
}

export interface UserGroup {
  code: string;
  description?: string;
  members: PersonRef[];
}

/** Everything the pages about users, groups, and roles show. */
export interface ServerAccess {
  users: UserAccount[];
  /** `null` if openBIS does not tell the user. */
  groups: UserGroup[] | null;
  /** `null` if openBIS does not tell the user. */
  roles: RoleEntry[] | null;
  /** The user is an administrator of the server. */
  canManage: boolean;
  /** What a role can apply to, without the server; only for administrators. */
  places: RoleScope[];
  currentUserId: string;
  /** openBIS 20.10 removes the roles of a user who is deactivated. */
  losesRoles: boolean;
}

/** Who can get a role, as far as openBIS tells it. */
export interface GranteeChoices {
  users: readonly PersonRef[];
  groups: readonly UserGroup[] | null;
}

/** Who has access to a space. */
export interface SpaceAccess {
  /** Roles for the space and for its projects. */
  roles: RoleEntry[];
  /** The user is an administrator of the space or of the server. */
  canManage: boolean;
  /** Only for administrators. */
  choices: GranteeChoices;
  currentUserId: string;
  /** The space and its projects. */
  places: RoleScope[];
}

/** Users to add, and the group they come into. */
export interface NewUsers {
  /** Login names. Those of users who are in openBIS already stay as they are. */
  userIds: string[];
  groupCode?: string;
}

export interface GroupChanges {
  description?: string;
  /** Login names. */
  add?: string[];
  remove?: string[];
}
