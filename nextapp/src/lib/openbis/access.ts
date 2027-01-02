/** Users, groups, and roles. */
import {
  getRolesIn,
  ROLE_GONE,
  SERVER_SCOPE,
  toScopeCodes,
} from "@/lib/access/access";
import type {
  GroupChanges,
  NewRole,
  NewUsers,
  RoleEntry,
  ServerAccess,
  SpaceAccess,
  UserAccount,
  UserGroup,
} from "@/lib/access/model";
import type { TypeChangeFailure } from "@/lib/masterdata/typeSettings";
import { formatUserName } from "@/lib/utils/userFunctions";
import type {
  PersonDto,
  ProjectDto,
  Ref,
  RoleAssignmentDto,
  SearchResultDto,
  SpaceDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import { canManageTypes, fetchOwnRoles, toSpaceRoles } from "./fetchSpaceRoles";
import { getServerCapabilities } from "./getServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";
import { fetchSessionUser } from "./session";
import { toPerson } from "./toModel";

/** openBIS keeps it with the deletion, and demands one. */
const DELETION_REASON = "Deleted in NextLaBIS";

interface AccountDto extends PersonDto {
  active: boolean | null;
  registrationDate: number | null;
}

interface GroupDto {
  code: string;
  description: string | null;
  users: Ref<PersonDto>[] | null;
}

interface RoleDto extends Omit<RoleAssignmentDto, "authorizationGroup"> {
  id: Ref<{ techId: number }>;
  project: Ref<ProjectDto> | null;
  authorizationGroup: Ref<GroupDto> | null;
}

const SPACE = dto("space.fetchoptions.SpaceFetchOptions");
const GROUP =
  "authorizationgroup.fetchoptions.AuthorizationGroupFetchOptions" as const;

const ROLE = dto("roleassignment.fetchoptions.RoleAssignmentFetchOptions", {
  space: SPACE,
  project: dto("project.fetchoptions.ProjectFetchOptions", { space: SPACE }),
  user: PERSON,
  authorizationGroup: dto(GROUP),
});

const toPersonId = (permId: string) =>
  dto("person.id.PersonPermId", { permId });
const toGroupId = (permId: string) =>
  dto("authorizationgroup.id.AuthorizationGroupPermId", { permId });
const toRoleId = (id: string) =>
  dto("roleassignment.id.RoleAssignmentTechId", { techId: Number(id) });

/** openBIS 20.10 refuses it to users without any administration rights. */
const orHidden = <T>(request: Promise<T>): Promise<T | null> =>
  request.catch((error: unknown) => {
    if (error instanceof OpenbisError && error.category === "permission")
      return null;
    throw error;
  });

function toRoleEntry(reader: DtoReader, dtoOfRole: RoleDto): RoleEntry | null {
  const { user, authorizationGroup, project, space, role, id } = dtoOfRole;
  const person = toPerson(reader, user);
  const group = authorizationGroup && reader.read(authorizationGroup);
  const grantee = person
    ? ({ kind: "USER", id: person.userId } as const)
    : group && ({ kind: "GROUP", id: group.code } as const);
  if (!grantee) return null;
  return {
    id: String(reader.read(id).techId),
    grantee,
    granteeName: person ? formatUserName(person) : grantee.id,
    scope: project
      ? reader.read(reader.read(project).identifier).identifier
      : space
        ? `/${reader.read(space).code}`
        : SERVER_SCOPE,
    role,
  };
}

/** The roles the user may see, those for the whole server first. */
async function fetchRoles(session: OpenbisSession): Promise<RoleEntry[]> {
  const result = await callOpenbis<SearchResultDto<RoleDto>>(
    session,
    "searchRoleAssignments",
    [dto("roleassignment.search.RoleAssignmentSearchCriteria"), ROLE],
  );
  const reader = createDtoReader(result);
  return result.objects
    .flatMap((ref) => toRoleEntry(reader, reader.read(ref)) ?? [])
    .sort(
      (a, b) =>
        a.scope.localeCompare(b.scope) ||
        a.granteeName.localeCompare(b.granteeName),
    );
}

async function fetchUsers(session: OpenbisSession): Promise<UserAccount[]> {
  const result = await callOpenbis<SearchResultDto<AccountDto>>(
    session,
    "searchPersons",
    [dto("person.search.PersonSearchCriteria"), PERSON],
  );
  const reader = createDtoReader(result);
  return result.objects
    .flatMap((ref) => {
      const person = toPerson(reader, ref);
      const { active, registrationDate } = reader.read(ref);
      return person
        ? {
            ...person,
            isActive: active !== false,
            registrationDate:
              registrationDate === null
                ? undefined
                : new Date(registrationDate),
          }
        : [];
    })
    .sort((a, b) => a.userId.localeCompare(b.userId));
}

async function fetchGroups(session: OpenbisSession): Promise<UserGroup[]> {
  const result = await callOpenbis<SearchResultDto<GroupDto>>(
    session,
    "searchAuthorizationGroups",
    [
      dto("authorizationgroup.search.AuthorizationGroupSearchCriteria"),
      dto(GROUP, { users: PERSON }),
    ],
  );
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => reader.read(ref))
    .map(({ code, description, users }) => ({
      code,
      description: description ?? undefined,
      members: (users ?? [])
        .flatMap((user) => toPerson(reader, user) ?? [])
        .sort((a, b) => a.userId.localeCompare(b.userId)),
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

/** All spaces and projects as scopes of roles. */
async function fetchPlacesForRoles(session: OpenbisSession): Promise<string[]> {
  const result = await callOpenbis<SearchResultDto<SpaceDto>>(
    session,
    "searchSpaces",
    [
      dto("space.search.SpaceSearchCriteria"),
      dto("space.fetchoptions.SpaceFetchOptions", {
        projects: dto("project.fetchoptions.ProjectFetchOptions"),
      }),
    ],
  );
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => reader.read(ref))
    .flatMap(({ code, projects }) => [
      `/${code}`,
      ...(projects ?? []).map(
        (ref) => reader.read(reader.read(ref).identifier).identifier,
      ),
    ])
    .sort((a, b) => a.localeCompare(b));
}

export async function fetchServerAccess(
  session: OpenbisSession,
): Promise<ServerAccess> {
  const [users, groups, roles, ownRoles, { userId }, { majorVersion }] =
    await Promise.all([
      fetchUsers(session),
      orHidden(fetchGroups(session)),
      orHidden(fetchRoles(session)),
      fetchOwnRoles(session),
      fetchSessionUser(session),
      getServerCapabilities(session),
    ]);
  const canManage = canManageTypes(ownRoles);
  return {
    users,
    groups,
    roles,
    canManage,
    places: canManage ? await fetchPlacesForRoles(session) : [],
    currentUserId: userId,
    losesRoles: majorVersion === 3,
  };
}

/** @returns `null` if openBIS does not tell the user who has access */
export async function fetchSpaceAccess(
  session: OpenbisSession,
  spaceCode: string,
): Promise<SpaceAccess | null> {
  const [roles, ownRoles, { userId }] = await Promise.all([
    orHidden(fetchRoles(session)),
    fetchOwnRoles(session),
    fetchSessionUser(session),
  ]);
  if (!roles) return null;
  const canManage = toSpaceRoles(ownRoles)(spaceCode) === "ADMIN";
  const [users, groups, places] = canManage
    ? await Promise.all([
        fetchUsers(session),
        orHidden(fetchGroups(session)),
        fetchPlacesForRoles(session),
      ])
    : [[], null, []];
  return {
    roles: getRolesIn(roles, spaceCode),
    canManage,
    choices: { users, groups },
    currentUserId: userId,
    places: places.filter((place) => toScopeCodes(place)[0] === spaceCode),
  };
}

/** Runs all operations, or none if openBIS refuses one. */
const sendOperations = <T>(
  session: OpenbisSession,
  operations: readonly unknown[],
) =>
  callOpenbis<{ results: Ref<T>[] }>(session, "executeOperations", [
    operations,
    dto("operation.SynchronousOperationExecutionOptions"),
  ]);

/**
 * Adds users, and all of them to a group. openBIS takes names and email
 * addresses from the service that checks the passwords, which has to know the
 * users already. Who is in openBIS already only comes into the group.
 */
export async function sendNewUsers(
  session: OpenbisSession,
  { userIds, groupCode }: NewUsers,
) {
  const stored = new Set(
    (await fetchUsers(session)).map(({ userId }) => userId),
  );
  const added = userIds.filter((userId) => !stored.has(userId));
  const operations = [
    ...(added.length > 0
      ? [
          dto("person.create.CreatePersonsOperation", {
            creations: added.map((userId) =>
              dto("person.create.PersonCreation", { userId }),
            ),
          }),
        ]
      : []),
    ...(groupCode
      ? [
          dto("authorizationgroup.update.UpdateAuthorizationGroupsOperation", {
            updates: [toGroupUpdate(groupCode, { add: userIds })],
          }),
        ]
      : []),
  ];
  if (operations.length > 0) await sendOperations(session, operations);
}

const changed = (value: unknown) =>
  dto("common.update.FieldUpdateValue", { value, isModified: true });

/** Lets a user sign in, or not any more. */
export const sendUserActivation = (
  session: OpenbisSession,
  userId: string,
  isActive: boolean,
) =>
  callOpenbis(session, "updatePersons", [
    [
      dto("person.update.PersonUpdate", {
        userId: toPersonId(userId),
        active: changed(isActive),
      }),
    ],
  ]);

export const sendUserDeletion = (session: OpenbisSession, userId: string) =>
  callOpenbis(session, "deletePersons", [
    [toPersonId(userId)],
    dto("person.delete.PersonDeletionOptions", { reason: DELETION_REASON }),
  ]).catch((error: unknown) => {
    // openBIS has no other text when a user has registered something.
    if (
      error instanceof OpenbisError &&
      /^Could not commit Hibernate transaction/.test(error.message)
    )
      throw new OpenbisError(
        "conflict",
        "This user has created something in openBIS, so the account has to stay. Deactivate it instead.",
      );
    throw error;
  });

export const sendNewGroup = (
  session: OpenbisSession,
  code: string,
  description: string,
) =>
  callOpenbis(session, "createAuthorizationGroups", [
    [
      dto("authorizationgroup.create.AuthorizationGroupCreation", {
        code,
        description: description || null,
      }),
    ],
  ]);

function toGroupUpdate(
  code: string,
  { description, add = [], remove = [] }: GroupChanges,
) {
  const toAction = (name: "Add" | "Remove", userIds: readonly string[]) =>
    userIds.length > 0
      ? [
          dto(`common.update.ListUpdateAction${name}`, {
            items: userIds.map(toPersonId),
          }),
        ]
      : [];
  return dto("authorizationgroup.update.AuthorizationGroupUpdate", {
    groupId: toGroupId(code),
    ...(description !== undefined && {
      description: changed(description || null),
    }),
    userIds: dto("common.update.IdListUpdateValue", {
      actions: [...toAction("Add", add), ...toAction("Remove", remove)],
    }),
  });
}

export const sendGroupChanges = (
  session: OpenbisSession,
  code: string,
  changes: GroupChanges,
) =>
  callOpenbis(session, "updateAuthorizationGroups", [
    [toGroupUpdate(code, changes)],
  ]);

export const sendGroupDeletion = (session: OpenbisSession, code: string) =>
  callOpenbis(session, "deleteAuthorizationGroups", [
    [toGroupId(code)],
    dto("authorizationgroup.delete.AuthorizationGroupDeletionOptions", {
      reason: DELETION_REASON,
    }),
  ]);

function toRoleCreation({ grantee, scope, role }: NewRole) {
  const [space, project] = toScopeCodes(scope);
  return dto("roleassignment.create.RoleAssignmentCreation", {
    role,
    ...(grantee.kind === "USER"
      ? { userId: toPersonId(grantee.id) }
      : { authorizationGroupId: toGroupId(grantee.id) }),
    ...(project
      ? {
          projectId: dto("project.id.ProjectIdentifier", { identifier: scope }),
        }
      : space && {
          spaceId: dto("space.id.SpacePermId", { permId: space }),
        }),
  });
}

/**
 * Gives a role to somebody.
 *
 * @param replacedId The role it replaces, in the same transaction; openBIS
 *   cannot change a role
 * @returns The id of the new role
 */
export async function sendNewRole(
  session: OpenbisSession,
  role: NewRole,
  replacedId?: string,
): Promise<string> {
  // openBIS deletes a role that is gone without a word, and would then give
  // somebody the new one who has just lost the old one.
  if (replacedId !== undefined) {
    const stored = await callOpenbis<Record<string, unknown>>(
      session,
      "getRoleAssignments",
      [
        [toRoleId(replacedId)],
        dto("roleassignment.fetchoptions.RoleAssignmentFetchOptions"),
      ],
    );
    if (Object.keys(stored).length === 0)
      throw new OpenbisError("conflict", ROLE_GONE);
  }
  const answer = await sendOperations<{
    objectIds?: Ref<{ techId: number }>[];
  }>(session, [
    ...(replacedId === undefined
      ? []
      : [
          dto("roleassignment.delete.DeleteRoleAssignmentsOperation", {
            objectIds: [toRoleId(replacedId)],
            options: toRoleDeletion(),
          }),
        ]),
    dto("roleassignment.create.CreateRoleAssignmentsOperation", {
      creations: [toRoleCreation(role)],
    }),
  ]);
  const reader = createDtoReader(answer);
  const ids = answer.results.flatMap((ref) => reader.read(ref).objectIds ?? []);
  return String(reader.read(ids[0]).techId);
}

const toRoleDeletion = () =>
  dto("roleassignment.delete.RoleAssignmentDeletionOptions", {
    reason: DELETION_REASON,
  });

export const sendRoleDeletion = (session: OpenbisSession, id: string) =>
  callOpenbis(session, "deleteRoleAssignments", [
    [toRoleId(id)],
    toRoleDeletion(),
  ]);

/** What openBIS says, and what the user can do about it. */
const FAILURES: [RegExp, string][] = [
  [/^User with User Id /, "This user is in openBIS already."],
  [
    /^Role assignment already exists/,
    "This role has been assigned there already.",
  ],
  [
    /^Authorization group already exists/i,
    "There is a group with this code already.",
  ],
  [
    /^Object with PersonPermId = /,
    "openBIS does not have this user. An administrator of the server can add users.",
  ],
  [
    /^Object with AuthorizationGroupPermId = /,
    "openBIS does not have this group.",
  ],
];

/**
 * What the user can do about a refusal.
 *
 * @throws The error itself if the user can do nothing about it
 */
export function toAccessFailure(error: unknown): TypeChangeFailure {
  const unknown =
    error instanceof OpenbisError &&
    /^Following persons unknown by the authentication service: \[(.*)\]/.exec(
      error.message,
    );
  if (unknown)
    return {
      ok: false,
      formError: `The login service of openBIS does not know ${unknown[1].split(/,\s*/).join(", ")}. Add them there first, e.g. to LDAP or the password file.`,
    };
  const text =
    error instanceof OpenbisError &&
    FAILURES.find(([pattern]) => pattern.test(error.message))?.[1];
  if (text) return { ok: false, formError: text };
  return { ok: false, formError: toSaveFailure(error, {}).formError };
}
