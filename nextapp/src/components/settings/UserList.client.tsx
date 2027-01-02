"use client";

import { Badge, Button, Group, Select, Stack, Title } from "@mantine/core";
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
  filterUsers,
  getGroupsOf,
  getRolesOf,
  userHref,
  type UserFilter,
} from "@/lib/access/access";
import { requestNewUsers } from "@/lib/access/accessRequests";
import type { NewUsers, ServerAccess } from "@/lib/access/model";
import { formatCount } from "@/lib/utils/pluralize";
import { formatUserName } from "@/lib/utils/userFunctions";
import { NewUserDialog } from "./NewUserDialog.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { showDone } from "./UndoNotice.client";
import { useAddressState } from "./useAddressState";

const FILTER_LABELS: Record<UserFilter, string> = {
  all: "All users",
  active: "Active",
  inactive: "Inactive",
  withoutRole: "Without a role",
};

export interface UserListProps extends Pick<
  ServerAccess,
  "users" | "groups" | "roles" | "canManage"
> {
  /** By default the server does it. */
  onCreate?: typeof requestNewUsers;
}

/** All users of the server that the user may see. */
export function UserList({
  users,
  groups,
  roles,
  canManage,
  onCreate = requestNewUsers,
}: UserListProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  // openBIS 20.10 tells only administrators who has a role.
  const filters = (Object.keys(FILTER_LABELS) as UserFilter[]).filter(
    (value) => value !== "withoutRole" || (groups && roles),
  );
  const filter =
    filters.find((value) => value === address.get("show")) ?? "all";
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);
  const shown = filterByText(
    filterUsers({ users, groups, roles }, filter),
    shownText,
    (user) =>
      `${user.userId} ${formatUserName(user)} ${user.email ?? ""} ${user.isActive ? "" : "inactive"}`,
  );

  function finishAdding({ userIds, groupCode }: NewUsers) {
    // A new user needs a role next.
    if (userIds.length === 1 && !groupCode)
      return router.push(userHref(userIds[0]));
    dialog.close();
    showDone(
      `${formatCount(userIds.length, "user")} added${groupCode ? ` to ${groupCode}` : ""}`,
    );
    router.refresh();
  }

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
            Add users
          </Button>
        )}
      </Group>
      <TypeListFilter
        placeholder="Name, user ID, or email"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        result={formatCount(shown.length, "user")}
      >
        {/* Who cannot sign in, for example. */}
        <Select
          aria-label="Which users"
          data={filters.map((value) => ({
            value,
            label: FILTER_LABELS[value],
          }))}
          value={filter}
          onChange={(value) =>
            address.set("show", !value || value === "all" ? "" : value)
          }
          allowDeselect={false}
          w={170}
        />
      </TypeListFilter>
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
        pageSize={100}
        listKey={`${filter} ${shownText}`}
        emptyMessage="No user matches the filter"
      />
      <NewUserDialog
        knownIds={users.map(({ userId }) => userId)}
        groupCodes={groups?.map(({ code }) => code)}
        opened={opened}
        onClose={dialog.close}
        onSubmit={onCreate}
        onDone={finishAdding}
      />
    </Stack>
  );
}
