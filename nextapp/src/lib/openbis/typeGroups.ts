/** Reads and changes the groups of object types; only openBIS 7 has them. */
import {
  getLock,
  type MembershipChange,
  type TypeGroup,
  type TypeGroupChange,
  type TypeGroupSettings,
} from "@/lib/masterdata/typeGroups";
import type { Ref, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

const DELETION_REASON = "Deleted in NextLaBIS";

interface TypeGroupDto {
  code: string;
  managedInternally: boolean;
  typeGroupAssignments: Ref<{ sampleType: Ref<{ code: string }> }>[] | null;
}

/** An object type in a group. */
interface Membership {
  group: string;
  type: string;
}

const toGroupId = (code: string) =>
  dto("typegroup.id.TypeGroupId", { permId: code });

const toTypeId = (code: string) =>
  dto("entitytype.id.EntityTypePermId", { permId: code, entityKind: "SAMPLE" });

export async function fetchTypeGroups(
  session: OpenbisSession,
): Promise<TypeGroup[]> {
  const result = await callOpenbis<SearchResultDto<TypeGroupDto>>(
    session,
    "searchTypeGroups",
    [
      dto("typegroup.search.TypeGroupSearchCriteria"),
      dto("typegroup.fetchoptions.TypeGroupFetchOptions", {
        typeGroupAssignments: dto(
          "typegroup.fetchoptions.TypeGroupAssignmentFetchOptions",
          { sampleType: dto("sample.fetchoptions.SampleTypeFetchOptions") },
        ),
      }),
    ],
  );
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => {
      const { code, managedInternally, typeGroupAssignments } =
        reader.read(ref);
      return {
        code,
        typeCodes: (typeGroupAssignments ?? [])
          .map((each) => reader.read(reader.read(each).sampleType).code)
          .sort((a, b) => a.localeCompare(b)),
        lockedBecause: getLock(code, managedInternally),
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}

const toAdditions = (memberships: readonly Membership[]) =>
  memberships.length > 0
    ? [
        dto("typegroup.create.CreateTypeGroupAssignmentsOperation", {
          creations: memberships.map(({ group, type }) =>
            dto("typegroup.create.TypeGroupAssignmentCreation", {
              typeGroupId: toGroupId(group),
              sampleTypeId: toTypeId(type),
            }),
          ),
        }),
      ]
    : [];

const toRemovals = (memberships: readonly Membership[]) =>
  memberships.length > 0
    ? [
        dto("typegroup.delete.DeleteTypeGroupAssignmentOperation", {
          objectIds: memberships.map(({ group, type }) =>
            dto("typegroup.id.TypeGroupAssignmentId", {
              typeGroupId: toGroupId(group),
              sampleTypeId: toTypeId(type),
            }),
          ),
          options: dto("typegroup.delete.TypeGroupAssignmentDeletionOptions", {
            reason: DELETION_REASON,
          }),
        }),
      ]
    : [];

/** All operations or none, one after the other. */
async function execute(session: OpenbisSession, operations: unknown[]) {
  if (operations.length === 0) return;
  await callOpenbis(session, "executeOperations", [
    operations,
    dto("operation.SynchronousOperationExecutionOptions", {
      executeInOrder: true,
    }),
  ]);
}

/** openBIS would say that a space with the code exists. */
function checkIsFree(groups: readonly TypeGroup[], code: string) {
  if (groups.some((group) => group.code.toUpperCase() === code))
    throw new OpenbisError("conflict", `Type group ${code} already exists`);
}

export async function sendNewTypeGroup(
  session: OpenbisSession,
  { code, typeCodes }: TypeGroupSettings,
): Promise<void> {
  checkIsFree(await fetchTypeGroups(session), code);
  await execute(session, [
    dto("typegroup.create.CreateTypeGroupsOperation", {
      creations: [dto("typegroup.create.TypeGroupCreation", { code })],
    }),
    ...toAdditions(typeCodes.map((type) => ({ group: code, type }))),
  ]);
}

/**
 * openBIS refuses to add a type twice, or to remove one that is not there, so
 * what somebody else has done already is left out.
 */
function toMembershipOperations(
  groups: readonly TypeGroup[],
  added: readonly Membership[],
  removed: readonly Membership[],
) {
  const isThere = ({ group, type }: Membership) =>
    groups.some(
      ({ code, typeCodes }) => code === group && typeCodes.includes(type),
    );
  return [
    ...toAdditions(added.filter((each) => !isThere(each))),
    ...toRemovals(removed.filter(isThere)),
  ];
}

/** Changes the code of a group, and which types are in it. */
export async function sendTypeGroupChange(
  session: OpenbisSession,
  group: string,
  { code = group, added, removed }: TypeGroupChange,
): Promise<void> {
  const groups = await fetchTypeGroups(session);
  const isRenamed = code !== group;
  if (isRenamed) checkIsFree(groups, code);
  const toMemberships = (types: string[]) =>
    types.map((type) => ({ group, type }));
  await execute(session, [
    ...toMembershipOperations(
      groups,
      toMemberships(added),
      toMemberships(removed),
    ),
    // At the end, because the others name the old code.
    ...(isRenamed
      ? [
          dto("typegroup.update.UpdateTypeGroupsOperation", {
            updates: [
              dto("typegroup.update.TypeGroupUpdate", {
                typeGroupId: toGroupId(group),
                code: dto("common.update.FieldUpdateValue", {
                  value: code,
                  isModified: true,
                }),
              }),
            ],
          }),
        ]
      : []),
  ]);
}

/** Changes which groups an object type is in. */
export async function sendGroupsOfType(
  session: OpenbisSession,
  type: string,
  { added, removed }: MembershipChange,
): Promise<void> {
  const toMemberships = (groups: string[]) =>
    groups.map((group) => ({ group, type }));
  await execute(
    session,
    toMembershipOperations(
      await fetchTypeGroups(session),
      toMemberships(added),
      toMemberships(removed),
    ),
  );
}

/** The object types in it stay. */
export async function sendTypeGroupDeletion(
  session: OpenbisSession,
  code: string,
): Promise<void> {
  await callOpenbis(session, "deleteTypeGroups", [
    [toGroupId(code)],
    dto("typegroup.delete.TypeGroupDeletionOptions", {
      reason: DELETION_REASON,
    }),
  ]);
}
