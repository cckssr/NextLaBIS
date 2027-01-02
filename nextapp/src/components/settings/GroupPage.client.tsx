"use client";

import {
  ActionIcon,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconPencil, IconX } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { getRolesOf, GROUPS_HREF, userHref } from "@/lib/access/access";
import {
  requestGroupChange,
  requestGroupDeletion,
  requestNewUsers,
} from "@/lib/access/accessRequests";
import type { ServerAccess, UserGroup } from "@/lib/access/model";
import { formatCount } from "@/lib/utils/pluralize";
import { formatUserName } from "@/lib/utils/userFunctions";
import { AddRoleButton } from "./AddRoleButton.client";
import { ConfirmDialog } from "./ConfirmDialog.client";
import { GroupDialog } from "./GroupDialog.client";
import { HiddenAccessNotice } from "./HiddenAccessNotice.client";
import { NewUserDialog } from "./NewUserDialog.client";
import { RoleTable, type RoleChangeProps } from "./RoleTable.client";
import { SettingsFailure } from "./SettingsFailure.client";
import { TypeMenu } from "./TypeMenu.client";
import { showDone } from "./UndoNotice.client";
import { useInstantChange } from "./useInstantChange";
import { UserInput } from "./UserInput.client";

export interface GroupPageProps extends RoleChangeProps {
  group: UserGroup;
  access: ServerAccess;
  /** By default the server does all of it. */
  onChange?: typeof requestGroupChange;
  onDelete?: typeof requestGroupDeletion;
  onAddUsers?: typeof requestNewUsers;
}

/** A group: its members, and the roles all of them have. */
export function GroupPage({
  group,
  access,
  onChange = requestGroupChange,
  onDelete = requestGroupDeletion,
  onAddUsers = requestNewUsers,
  ...changes
}: GroupPageProps) {
  const { code, description = "", members } = group;
  const { canManage, places, users, currentUserId } = access;
  const router = useRouter();
  const [dialog, setDialog] = useState<
    "settings" | "delete" | "leave" | "users" | null
  >(null);
  const [newMember, setNewMember] = useState("");
  const { change, failure, setFailure, isPending } = useInstantChange();
  const roles = getRolesOf(access.roles ?? [], { kind: "GROUP", id: code });
  const close = () => setDialog(null);
  const isMember = (userId: string) =>
    members.some((member) => member.userId === userId);
  const nameOf = (userId: string) =>
    formatUserName(users.find((user) => user.userId === userId)) || userId;

  async function addMember(userId: string) {
    const hasWorked = await change({
      send: () => onChange(code, { add: [userId] }),
      done: `${nameOf(userId)} added to ${code}`,
      undo: () => onChange(code, { remove: [userId] }),
    });
    if (hasWorked) setNewMember("");
  }

  const removeMember = (userId: string) =>
    change({
      send: () => onChange(code, { remove: [userId] }),
      done: `${nameOf(userId)} removed from ${code}`,
      // Nobody can undo it who has lost the right to.
      undo:
        userId === currentUserId
          ? undefined
          : () => onChange(code, { add: [userId] }),
    });

  const columns: ColumnDef[] = [
    { key: "name", label: "Name", linkKey: "href" },
    { key: "userId", label: "User ID" },
    ...(canManage
      ? [
          {
            key: "remove",
            label: "Remove",
            hiddenLabel: true,
            sortable: false,
            sticky: true,
            minWidth: 48,
            render: (row: { userId?: unknown; name?: unknown }) => {
              const userId = String(row.userId);
              return (
                <Tooltip label="Remove from the group">
                  <ActionIcon
                    variant="subtle"
                    color="danger"
                    aria-label={`Remove ${row.name} from ${code}`}
                    disabled={isPending}
                    onClick={() =>
                      userId === currentUserId
                        ? setDialog("leave")
                        : void removeMember(userId)
                    }
                  >
                    <IconX size={16} aria-hidden />
                  </ActionIcon>
                </Tooltip>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <Stack gap="lg">
      {/* Which group it is, and what an administrator can do with it. */}
      <Stack gap={4}>
        <Group gap="sm">
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            {code}
          </Title>
          {canManage && (
            <Group ms="auto">
              <TypeMenu code={code} onDelete={() => setDialog("delete")}>
                <Menu.Item
                  leftSection={<IconPencil size={16} aria-hidden />}
                  onClick={() => setDialog("settings")}
                >
                  Edit description
                </Menu.Item>
              </TypeMenu>
            </Group>
          )}
        </Group>
        {description && (
          <Text size="sm" style={{ overflowWrap: "anywhere" }}>
            {description}
          </Text>
        )}
      </Stack>
      {/* Who is in it, and a new member. */}
      <Stack component="section" gap="xs">
        <Group justify="space-between" gap="sm">
          <Title order={2} size="h4">
            Members ({members.length})
          </Title>
          {canManage && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const userId = newMember.trim();
                if (!userId) return;
                if (isMember(userId))
                  return setFailure({
                    text: `${userId} is a member already.`,
                  });
                void addMember(userId);
              }}
            >
              <Group gap="xs" wrap="nowrap">
                <UserInput
                  size="xs"
                  aria-label="User ID of a new member"
                  placeholder="User ID or name"
                  users={users.filter(({ userId }) => !isMember(userId))}
                  value={newMember}
                  onChange={setNewMember}
                  disabled={isPending}
                />
                <Button
                  type="submit"
                  variant="default"
                  size="xs"
                  flex="none"
                  loading={isPending}
                >
                  Add member
                </Button>
                <Button
                  variant="default"
                  size="xs"
                  flex="none"
                  disabled={isPending}
                  onClick={() => setDialog("users")}
                >
                  Add several
                </Button>
              </Group>
            </form>
          )}
        </Group>
        {/* Why openBIS refused the last change. */}
        <SettingsFailure failure={failure} />
        {members.length > 0 && (
          <SortableTable
            data={members.map((member) => ({
              userId: member.userId,
              name: formatUserName(member),
              href: userHref(member.userId),
            }))}
            columns={columns}
            rowKey="userId"
            showSearch={false}
            pageSize={100}
          />
        )}
      </Stack>
      {/* What all members may do. */}
      <Stack component="section" gap="xs">
        <Group justify="space-between">
          <Title order={2} size="h4">
            Roles{access.roles && ` (${roles.length})`}
          </Title>
          {canManage && (
            <AddRoleButton
              grantee={{ kind: "GROUP", id: code }}
              roles={roles}
              places={places}
              withServer
              onAssign={changes.onAssign}
            />
          )}
        </Group>
        {!access.roles ? (
          <HiddenAccessNotice name="roles" />
        ) : (
          roles.length > 0 && (
            <RoleTable
              roles={roles}
              canManage={canManage}
              currentUserId={currentUserId}
              groups={access.groups}
              hiddenColumn="grantee"
              {...changes}
            />
          )
        )}
      </Stack>
      <GroupDialog
        stored={{ code, description }}
        opened={dialog === "settings"}
        onClose={close}
        onSubmit={({ description: text }) =>
          onChange(code, { description: text })
        }
        onDone={() => {
          close();
          showDone(`Description of ${code} saved`);
          router.refresh();
        }}
      />
      <ConfirmDialog
        title="Delete group"
        action="Delete for good"
        opened={dialog === "delete"}
        onClose={close}
        onConfirm={() => onDelete(code)}
        onDone={() => {
          showDone(`${code} deleted`);
          router.push(GROUPS_HREF);
        }}
      >
        Delete {code}? Its members lose the roles they have through the group.
        This cannot be undone.
        {isMember(currentUserId) &&
          " You are a member, and can lose access yourself. Then only another administrator can give it back."}
      </ConfirmDialog>
      <ConfirmDialog
        title="Leave group"
        action="Leave group"
        opened={dialog === "leave"}
        onClose={close}
        onConfirm={async () => {
          await removeMember(currentUserId);
          return { ok: true, code };
        }}
        onDone={close}
      >
        You lose the roles you have through {code}. If you lose access, only
        another administrator can give it back.
      </ConfirmDialog>
      <NewUserDialog
        knownIds={users.map(({ userId }) => userId)}
        groupCode={code}
        opened={dialog === "users"}
        onClose={close}
        onSubmit={onAddUsers}
        onDone={({ userIds }) => {
          close();
          showDone(`${formatCount(userIds.length, "user")} added to ${code}`);
          router.refresh();
        }}
      />
    </Stack>
  );
}
