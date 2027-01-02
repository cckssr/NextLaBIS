"use client";

import { Group, Stack, Title } from "@mantine/core";
import { useDeferredValue } from "react";

import { filterByText, formatScope, ROLE_LABELS } from "@/lib/access/access";
import type { ServerAccess } from "@/lib/access/model";
import { formatCount } from "@/lib/utils/pluralize";
import { AddRoleButton } from "./AddRoleButton.client";
import { HiddenAccessNotice } from "./HiddenAccessNotice.client";
import { RoleTable, type RoleChangeProps } from "./RoleTable.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export type RoleListProps = Pick<
  ServerAccess,
  "roles" | "users" | "groups" | "places" | "canManage" | "currentUserId"
> &
  RoleChangeProps;

/** All roles of the server that the user may see. */
export function RoleList({
  roles,
  users,
  groups,
  places,
  canManage,
  currentUserId,
  ...changes
}: RoleListProps) {
  const address = useAddressState();
  const text = address.get("q") ?? "";
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);
  const shown = filterByText(
    roles ?? [],
    shownText,
    ({ granteeName, grantee, scope, role }) =>
      `${granteeName} ${grantee.id} ${formatScope(scope)} ${ROLE_LABELS[role]}`,
  );
  return (
    <Stack gap="md">
      {/* What the list shows, and a new role. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Roles
        </Title>
        {canManage && (
          <AddRoleButton
            choices={{ users, groups }}
            roles={roles ?? []}
            places={places}
            withServer
            isMain
            onAssign={changes.onAssign}
          />
        )}
      </Group>
      {roles ? (
        <>
          <TypeListFilter
            placeholder="User, group, space, or role"
            defaultText={text}
            onTextChange={(value) => address.set("q", value)}
            result={formatCount(shown.length, "role")}
          />
          <RoleTable
            roles={shown}
            canManage={canManage}
            currentUserId={currentUserId}
            groups={groups}
            listKey={shownText}
            {...changes}
          />
        </>
      ) : (
        <HiddenAccessNotice name="roles" />
      )}
    </Stack>
  );
}
