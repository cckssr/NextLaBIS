"use client";

import { Badge, Button, Group, Stack, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useDeferredValue } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import {
  filterByText,
  getGroupsOf,
  getRolesOf,
  userHref,
} from "@/lib/access/access";
import { requestNewUser } from "@/lib/access/accessRequests";
import type { ServerAccess } from "@/lib/access/model";
import { formatCount } from "@/lib/utils/pluralize";
import { formatUserName } from "@/lib/utils/userFunctions";
import { NewUserDialog } from "./NewUserDialog.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface UserListProps extends Pick<
  ServerAccess,
  "users" | "groups" | "roles" | "canManage"
> {
  /** By default the server does it. */
  onCreate?: typeof requestNewUser;
}

/** All users of the server that the user may see. */
export function UserList({
  users,
  groups,
  roles,
  canManage,
  onCreate = requestNewUser,
}: UserListProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);
  const shown = filterByText(
    users,
    shownText,
    (user) =>
      `${user.userId} ${formatUserName(user)} ${user.email ?? ""} ${user.isActive ? "" : "inactive"}`,
  );

  const columns: ColumnDef[] = [
    { key: "name", label: "Name", linkKey: "href" },
    {
      key: "userId",
      label: "User ID",
      render: (row) => (
        <Group gap="xs">
          {row.userId}
          {row.status && (
            <Badge variant="default" tt="none">
              {row.status}
            </Badge>
          )}
        </Group>
      ),
    },
    { key: "email", label: "Email" },
    ...(groups ? [{ key: "groups", label: "Groups" }] : []),
    ...(roles ? [{ key: "roles", label: "Own roles", minWidth: 110 }] : []),
  ];

  return (
    <Stack gap="md">
      {/* What the list shows, and a new user. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Users
        </Title>
        {canManage && (
          <Button
            leftSection={<IconPlus size={16} aria-hidden />}
            onClick={dialog.open}
          >
            Add user
          </Button>
        )}
      </Group>
      <TypeListFilter
        placeholder="Name, user ID, or email"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        scope="all"
        onScopeChange={() => undefined}
        result={formatCount(shown.length, "user")}
      />
      <SortableTable
        data={shown.map((user) => ({
          userId: user.userId,
          name: formatUserName(user),
          href: userHref(user.userId),
          status: user.isActive ? "" : "Inactive",
          email: user.email ?? "",
          groups: getGroupsOf(groups ?? [], user.userId)
            .map(({ code }) => code)
            .join(", "),
          roles: getRolesOf(roles ?? [], { kind: "USER", id: user.userId })
            .length,
        }))}
        columns={columns}
        rowKey="userId"
        showSearch={false}
        emptyMessage="No user matches the filter"
      />
      <NewUserDialog
        opened={opened}
        onClose={dialog.close}
        onSubmit={onCreate}
        // A new user needs a role next.
        onDone={(userId) => router.push(userHref(userId))}
      />
    </Stack>
  );
}
