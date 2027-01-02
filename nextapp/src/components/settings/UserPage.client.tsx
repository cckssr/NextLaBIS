"use client";

import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconDots, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  getGroupsOf,
  getRolesOf,
  groupHref,
  USERS_HREF,
} from "@/lib/access/access";
import {
  requestUserActivation,
  requestUserDeletion,
} from "@/lib/access/accessRequests";
import type { ServerAccess, UserAccount } from "@/lib/access/model";
import { formatUserName } from "@/lib/utils/userFunctions";
import { AddRoleButton } from "./AddRoleButton.client";
import { ConfirmDialog } from "./ConfirmDialog.client";
import { HiddenAccessNotice } from "./HiddenAccessNotice.client";
import { RoleTable, type RoleChangeProps } from "./RoleTable.client";

export interface UserPageProps extends RoleChangeProps {
  user: UserAccount;
  access: ServerAccess;
  /** By default the server does both. */
  onActivate?: typeof requestUserActivation;
  onDelete?: typeof requestUserDeletion;
}

/** A user: status, groups, and roles, the own ones and those of the groups. */
export function UserPage({
  user,
  access,
  onActivate = requestUserActivation,
  onDelete = requestUserDeletion,
  ...changes
}: UserPageProps) {
  const { userId, email, isActive } = user;
  const { canManage, currentUserId, places, losesRoles } = access;
  const router = useRouter();
  const [dialog, setDialog] = useState<"status" | "delete" | null>(null);
  const name = formatUserName(user);
  const groups = getGroupsOf(access.groups ?? [], userId);
  const ownRoles = getRolesOf(access.roles ?? [], { kind: "USER", id: userId });
  const groupRoles = groups.flatMap(({ code }) =>
    getRolesOf(access.roles ?? [], { kind: "GROUP", id: code }),
  );
  const isDataStore = ownRoles.some(({ role }) => role === "ETL_SERVER");
  const close = () => setDialog(null);

  function showDone(message: string) {
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message,
    });
  }

  return (
    <Stack gap="lg">
      {/* Who it is, and what an administrator can do with the account. */}
      <Stack gap={4}>
        <Group gap="sm">
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            {name}
          </Title>
          {!isActive && (
            <Badge variant="default" tt="none">
              Inactive
            </Badge>
          )}
          {/* Not for openBIS itself, nor for administrators who would lock themselves out. */}
          {canManage && userId !== currentUserId && userId !== "system" && (
            <Group gap="xs" ms="auto">
              <Button variant="default" onClick={() => setDialog("status")}>
                {isActive ? "Deactivate" : "Activate"}
              </Button>
              <Menu position="bottom-end" keepMounted={false}>
                <Menu.Target>
                  <ActionIcon
                    variant="default"
                    size="input-sm"
                    aria-label={`Actions for ${userId}`}
                  >
                    <IconDots size={18} aria-hidden />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item
                    color="danger"
                    leftSection={<IconTrash size={16} aria-hidden />}
                    onClick={() => setDialog("delete")}
                  >
                    Delete
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          )}
        </Group>
        <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {[name !== userId && userId, email].filter(Boolean).join(" · ")}
        </Text>
      </Stack>
      {/* Groups, whose roles the user has as well. */}
      <Stack component="section" gap="xs">
        <Title order={2} size="h4">
          Groups{access.groups && ` (${groups.length})`}
        </Title>
        {!access.groups ? (
          <HiddenAccessNotice name="groups" />
        ) : (
          groups.length > 0 && (
            <Group gap="md">
              {groups.map(({ code }) => (
                <Anchor
                  key={code}
                  component={Link}
                  href={groupHref(code)}
                  size="sm"
                >
                  {code}
                </Anchor>
              ))}
            </Group>
          )
        )}
      </Stack>
      {/* Roles of the user alone. */}
      <Stack component="section" gap="xs">
        <Group justify="space-between">
          <Title order={2} size="h4">
            Roles{access.roles && ` (${ownRoles.length})`}
          </Title>
          {canManage && (
            <AddRoleButton
              grantee={{ kind: "USER", id: userId }}
              places={places}
              withServer
              onAssign={changes.onAssign}
            />
          )}
        </Group>
        {!access.roles ? (
          <HiddenAccessNotice name="roles" />
        ) : ownRoles.length > 0 ? (
          <RoleTable
            roles={ownRoles}
            canManage={canManage}
            currentUserId={currentUserId}
            hiddenColumn="grantee"
            {...changes}
          />
        ) : (
          groupRoles.length === 0 && (
            <Text size="sm" c="dimmed">
              Without a role, a user cannot sign in.
            </Text>
          )
        )}
      </Stack>
      {/* Roles that change only with the group. */}
      {groupRoles.length > 0 && (
        <Stack component="section" gap="xs">
          <Title order={2} size="h4">
            Roles of the groups ({groupRoles.length})
          </Title>
          <RoleTable roles={groupRoles} />
        </Stack>
      )}
      <ConfirmDialog
        title={isActive ? "Deactivate user" : "Activate user"}
        action={isActive ? "Deactivate" : "Activate"}
        isDangerous={isActive}
        opened={dialog === "status"}
        onClose={close}
        onConfirm={() => onActivate(userId, !isActive)}
        onDone={() => {
          close();
          showDone(`${name} ${isActive ? "deactivated" : "activated"}`);
          router.refresh();
        }}
      >
        {isActive &&
          isDataStore &&
          "A data store signs in with this account, and could no longer serve files. "}
        {isActive
          ? `${name} can no longer sign in. What they have created stays. ${
              losesRoles
                ? "openBIS also removes all roles, and activating does not bring them back."
                : "The roles stay. Whoever is signed in stays so until the session ends."
            }`
          : `${name} can sign in again${losesRoles ? ", but needs new roles" : ""}.`}
      </ConfirmDialog>
      <ConfirmDialog
        title="Delete user"
        action="Delete for good"
        opened={dialog === "delete"}
        onClose={close}
        onConfirm={() => onDelete(userId)}
        onDone={() => {
          showDone(`${name} deleted`);
          router.push(USERS_HREF);
        }}
      >
        Delete {name} with all roles? This cannot be undone. It works only for
        users who have never created anything; deactivate others instead.
      </ConfirmDialog>
    </Stack>
  );
}
