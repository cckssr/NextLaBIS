"use client";

import {
  ActionIcon,
  Anchor,
  Group,
  Select,
  Stack,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { getGroupsOf, groupHref } from "@/lib/access/access";
import type { requestGroupChange } from "@/lib/access/accessRequests";
import type { UserGroup } from "@/lib/access/model";
import { ConfirmDialog } from "./ConfirmDialog.client";
import { HiddenAccessNotice } from "./HiddenAccessNotice.client";
import { SettingsFailure } from "./SettingsFailure.client";
import { useInstantChange } from "./useInstantChange";

export interface UserGroupsProps {
  userId: string;
  name: string;
  /** All groups; `null` if openBIS does not tell them. */
  groups: readonly UserGroup[] | null;
  /** @default false */
  canManage?: boolean;
  /** Asks before users take themselves out of a group. @default false */
  isCurrentUser?: boolean;
  onChange: typeof requestGroupChange;
}

/** The groups of a user. An administrator changes them, which is saved at once. */
export function UserGroups({
  userId,
  name,
  groups,
  canManage = false,
  isCurrentUser = false,
  onChange,
}: UserGroupsProps) {
  const { change, failure, isPending } = useInstantChange();
  const [leaving, setLeaving] = useState<string | null>(null);
  const own = getGroupsOf(groups ?? [], userId).map(({ code }) => code);
  const others = (groups ?? [])
    .map(({ code }) => code)
    .filter((code) => !own.includes(code));

  const add = (code: string) =>
    change({
      send: () => onChange(code, { add: [userId] }),
      done: `${name} added to ${code}`,
      undo: () => onChange(code, { remove: [userId] }),
    });

  const remove = (code: string) =>
    change({
      send: () => onChange(code, { remove: [userId] }),
      done: `${name} removed from ${code}`,
      // Nobody can undo it who has lost the right to.
      undo: isCurrentUser ? undefined : () => onChange(code, { add: [userId] }),
    });

  return (
    <Stack component="section" gap="xs">
      <Group justify="space-between">
        <Title order={2} size="h4">
          Groups{groups && ` (${own.length})`}
        </Title>
        {canManage && others.length > 0 && (
          <Select
            // Empty again after a choice.
            key={own.join(" ")}
            size="xs"
            aria-label={`Add ${name} to a group`}
            placeholder="Add to group"
            searchable
            limit={50}
            nothingFoundMessage="No such group"
            data={others}
            value={null}
            disabled={isPending}
            onChange={(code) => code && void add(code)}
          />
        )}
      </Group>
      {/* Why openBIS refused the last change. */}
      <SettingsFailure failure={failure} />
      {!groups && <HiddenAccessNotice name="groups" />}
      {own.length > 0 && (
        <Group gap="md">
          {own.map((code) => (
            <Group key={code} gap={4} wrap="nowrap">
              <Anchor
                component={Link}
                href={groupHref(code)}
                size="sm"
                style={{ overflowWrap: "anywhere" }}
              >
                {code}
              </Anchor>
              {canManage && (
                <Tooltip label="Remove from the group">
                  <ActionIcon
                    variant="subtle"
                    color="danger"
                    size="sm"
                    aria-label={`Remove ${name} from ${code}`}
                    disabled={isPending}
                    onClick={() =>
                      isCurrentUser ? setLeaving(code) : void remove(code)
                    }
                  >
                    <IconX size={14} aria-hidden />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          ))}
        </Group>
      )}
      <ConfirmDialog
        title="Leave group"
        action="Leave group"
        opened={leaving !== null}
        onClose={() => setLeaving(null)}
        onConfirm={async () => {
          if (leaving) await remove(leaving);
          return { ok: true, code: "" };
        }}
        onDone={() => setLeaving(null)}
      >
        You lose the roles you have through {leaving}. If you lose access, only
        another administrator can give it back.
      </ConfirmDialog>
    </Stack>
  );
}
