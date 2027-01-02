"use client";

import {
  ActionIcon,
  Alert,
  Autocomplete,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPencil, IconX } from "@tabler/icons-react";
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
} from "@/lib/access/accessRequests";
import type { GroupChanges, ServerAccess, UserGroup } from "@/lib/access/model";
import { formatUserName } from "@/lib/utils/userFunctions";
import { AddRoleButton } from "./AddRoleButton.client";
import { ConfirmDialog } from "./ConfirmDialog.client";
import { GroupDialog } from "./GroupDialog.client";
import { HiddenAccessNotice } from "./HiddenAccessNotice.client";
import { RoleTable, type RoleChangeProps } from "./RoleTable.client";
import { TypeMenu } from "./TypeMenu.client";
import { UndoNotice } from "./UndoNotice.client";

export interface GroupPageProps extends RoleChangeProps {
  group: UserGroup;
  access: ServerAccess;
  /** By default the server does both. */
  onChange?: typeof requestGroupChange;
  onDelete?: typeof requestGroupDeletion;
}

/** A group: its members, and the roles all of them have. */
export function GroupPage({
  group,
  access,
  onChange = requestGroupChange,
  onDelete = requestGroupDeletion,
  ...changes
}: GroupPageProps) {
  const { code, description = "", members } = group;
  const { canManage, places, users } = access;
  const router = useRouter();
  const [dialog, setDialog] = useState<"settings" | "delete" | null>(null);
  const [newMember, setNewMember] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const roles = getRolesOf(access.roles ?? [], { kind: "GROUP", id: code });
  const close = () => setDialog(null);
  const isMember = (userId: string) =>
    members.some((member) => member.userId === userId);
  const names = new Map(
    users
      .filter(({ userId }) => !isMember(userId))
      .map((user) => [user.userId, formatUserName(user)]),
  );

  async function change(next: GroupChanges) {
    const result = await onChange(code, next);
    if (result.ok) router.refresh();
    return result;
  }

  async function changeMembers(
    next: GroupChanges,
    text: string,
    undo: GroupChanges,
  ) {
    setPending(true);
    setError(undefined);
    try {
      const result = await change(next);
      if (result.ok) {
        setNewMember("");
        notifications.show({
          icon: <IconCheck size={18} aria-hidden />,
          color: "success",
          autoClose: 10_000,
          message: <UndoNotice text={text} onUndo={() => change(undo)} />,
        });
      } else setError(result.formError);
    } catch {
      setError("The server did not answer. Load the page again.");
    }
    setPending(false);
  }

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
                    disabled={pending}
                    onClick={() =>
                      void changeMembers(
                        { remove: [userId] },
                        `${row.name} removed from ${code}`,
                        { add: [userId] },
                      )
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
        {description && <Text size="sm">{description}</Text>}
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
                  return setError(`${userId} is a member already.`);
                void changeMembers(
                  { add: [userId] },
                  `${names.get(userId) ?? userId} added to ${code}`,
                  { remove: [userId] },
                );
              }}
            >
              <Group gap="xs" wrap="nowrap">
                <Autocomplete
                  size="xs"
                  aria-label="User ID of a new member"
                  placeholder="User ID"
                  limit={50}
                  data={[...names.keys()]}
                  filter={({ options, search }) =>
                    options.filter(
                      (option) =>
                        "value" in option &&
                        `${option.value} ${names.get(option.value) ?? ""}`
                          .toLowerCase()
                          .includes(search.trim().toLowerCase()),
                    )
                  }
                  value={newMember}
                  onChange={setNewMember}
                  disabled={pending}
                />
                <Button
                  type="submit"
                  variant="default"
                  size="xs"
                  flex="none"
                  loading={pending}
                >
                  Add member
                </Button>
              </Group>
            </form>
          )}
        </Group>
        {/* Why openBIS refused the last change. */}
        {error && (
          <Alert color="danger" role="alert">
            {error}
          </Alert>
        )}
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
        onSubmit={(settings) => change({ description: settings.description })}
        onDone={close}
      />
      <ConfirmDialog
        title="Delete group"
        action="Delete for good"
        opened={dialog === "delete"}
        onClose={close}
        onConfirm={() => onDelete(code)}
        onDone={() => {
          notifications.show({
            icon: <IconCheck size={18} aria-hidden />,
            color: "success",
            message: `${code} deleted`,
          });
          router.push(GROUPS_HREF);
        }}
      >
        Delete {code}? Its members lose the roles they have through the group.
        This cannot be undone.
      </ConfirmDialog>
    </Stack>
  );
}
