"use client";

import { Anchor, Stack, Text } from "@mantine/core";
import Link from "next/link";

import { ROLES_HREF } from "@/lib/access/access";
import type { SpaceAccess } from "@/lib/access/model";
import { RoleTable, type RoleChangeProps } from "./RoleTable.client";

export type SpaceRolesProps = Pick<
  SpaceAccess,
  "roles" | "canManage" | "choices" | "currentUserId"
> &
  RoleChangeProps;

/** Who has a role in a space, and that this is not everybody with access. */
export function SpaceRoles({
  roles,
  canManage,
  choices,
  currentUserId,
  ...changes
}: SpaceRolesProps) {
  return (
    <Stack gap="xs">
      <RoleTable
        roles={roles}
        canManage={canManage}
        currentUserId={currentUserId}
        groups={choices.groups}
        {...changes}
      />
      {/* Only administrators of the server could change these. */}
      <Text size="sm" c="dimmed">
        Roles for the whole server apply here, too.{" "}
        <Anchor
          component={Link}
          href={`${ROLES_HREF}?q=whole%20server`}
          inherit
        >
          Show them
        </Anchor>
      </Text>
    </Stack>
  );
}
