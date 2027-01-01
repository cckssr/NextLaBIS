import type { OpenbisRole } from "@/lib/model/OpenBISModel";
import type { RoleAssignmentDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { fetchSessionUser } from "./session";

const ROLE_ASSIGNMENT = dto(
  "roleassignment.fetchoptions.RoleAssignmentFetchOptions",
  {
    space: dto("space.fetchoptions.SpaceFetchOptions"),
    user: PERSON,
    authorizationGroup: dto(
      "authorizationgroup.fetchoptions.AuthorizationGroupFetchOptions",
      { users: PERSON },
    ),
  },
);

/** The one with the most rights first. */
const ROLES: OpenbisRole[] = [
  "ADMIN",
  "POWER_USER",
  "USER",
  "OBSERVER",
  "ETL_SERVER",
  "DISABLED",
];

/**
 * openBIS 20.10 shows role assignments only to administrators of anything, not
 * even their own to others.
 */
const isHidden = (error: unknown) =>
  error instanceof OpenbisError && error.category === "permission";

/** A role of the user, their own or one of their groups. */
export interface OwnRole {
  role: OpenbisRole;
  /** What it applies to: the whole server, one space, or one project. */
  roleLevel: RoleAssignmentDto["roleLevel"];
  /** `null` unless it is for one space. */
  spaceCode: string | null;
}

/**
 * Loads the roles of the user, their own and those of their groups.
 *
 * @returns Nothing if openBIS 20.10 does not tell them. An administrator
 *   always knows
 */
export async function fetchOwnRoles(
  session: OpenbisSession,
): Promise<OwnRole[]> {
  const [{ userId }, result] = await Promise.all([
    fetchSessionUser(session),
    // Not the assignments of the person: those of groups are missing there.
    callOpenbis<SearchResultDto<RoleAssignmentDto>>(
      session,
      "searchRoleAssignments",
      [
        dto("roleassignment.search.RoleAssignmentSearchCriteria"),
        ROLE_ASSIGNMENT,
      ],
    ).catch((error: unknown) => {
      if (isHidden(error)) return { objects: [], totalCount: 0 };
      throw error;
    }),
  ]);
  const reader = createDtoReader(result);
  // Some users see the assignments of others as well.
  return result.objects
    .map((ref) => reader.read(ref))
    .filter(({ user, authorizationGroup }) => {
      const users =
        authorizationGroup === null
          ? [user]
          : (reader.read(authorizationGroup).users ?? []);
      return users.some(
        (ref) => ref !== null && reader.read(ref).userId === userId,
      );
    })
    .map(({ role, roleLevel, space }) => ({
      role,
      roleLevel,
      spaceCode: space === null ? null : reader.read(space).code,
    }));
}

/**
 * The role in each space. Of several, the one with the most rights counts. A
 * role for the whole server applies to every space; one for a project says
 * nothing about its space.
 *
 * @returns The role in the space with a code; `undefined` without one
 */
export const toSpaceRoles =
  (own: readonly OwnRole[]) =>
  (code: string): OpenbisRole | undefined =>
    ROLES.find((role) =>
      own.some(
        (assignment) =>
          assignment.role === role &&
          (assignment.roleLevel === "INSTANCE" ||
            assignment.spaceCode === code),
      ),
    );

/** Loads the role of the user in each space, see `toSpaceRoles`. */
export const fetchSpaceRoles = async (session: OpenbisSession) =>
  toSpaceRoles(await fetchOwnRoles(session));

/**
 * Whether the user may create spaces. The administrator of any space can, not
 * only that of the server. `getRights` does not know it.
 */
export const canCreateSpaces = (own: readonly OwnRole[]) =>
  own.some(
    ({ role, roleLevel }) =>
      (role === "ADMIN" || role === "ETL_SERVER") && roleLevel !== "PROJECT",
  );

/** Whether the user may change types: only the administrator of the server. */
export const canManageTypes = (own: readonly OwnRole[]) =>
  own.some(
    ({ role, roleLevel }) => role === "ADMIN" && roleLevel === "INSTANCE",
  );
