"use client";

import { Anchor, Group, MultiSelect, Stack, Text } from "@mantine/core";
import Link from "next/link";
import { Fragment, useState } from "react";

import {
  groupsOfType,
  toMembershipChange,
  type TypeGroup,
} from "@/lib/masterdata/typeGroups";
import { typesOfGroupHref } from "@/lib/masterdata/typeHref";
import { requestGroupsOfType } from "@/lib/masterdata/typeRequests";
import { SettingsFailure } from "./SettingsFailure.client";
import { useInstantChange } from "./useInstantChange";

export interface GroupsOfTypeProps {
  typeCode: string;
  /** All groups of the server. */
  groups: readonly TypeGroup[];
  /** The user is an administrator of the server. @default false */
  canEdit?: boolean;
  /** By default the server does it. */
  onChange?: typeof requestGroupsOfType;
}

/**
 * The groups that an object type is in. An administrator can choose others,
 * which is saved at once.
 */
export function GroupsOfType({
  typeCode,
  groups,
  canEdit = false,
  onChange = requestGroupsOfType,
}: GroupsOfTypeProps) {
  const stored = groupsOfType(groups, typeCode);
  /** What is being saved, until the page has it. */
  const [sent, setSent] = useState<string[] | null>(null);
  const { change, failure, isPending } = useInstantChange();
  const chosen = (isPending && sent) || stored;

  async function choose(next: string[]) {
    setSent(next);
    const hasWorked = await change({
      send: () => onChange(typeCode, toMembershipChange(stored, next)),
      done: `Groups of ${typeCode} saved`,
      undo: () => {
        setSent(null);
        return onChange(typeCode, toMembershipChange(next, stored));
      },
    });
    if (!hasWorked) setSent(null);
  }

  if (groups.length === 0) return null;
  if (canEdit)
    return (
      <Stack gap={4} maw={480}>
        <MultiSelect
          label="Type groups"
          placeholder={chosen.length === 0 ? "In no group" : undefined}
          // openBIS could not save these.
          data={groups.map(({ code, lockedBecause }) => ({
            value: code,
            label: code,
            disabled: lockedBecause !== undefined,
          }))}
          value={chosen}
          onChange={(next) => void choose(next)}
          disabled={isPending}
          searchable
          hidePickedOptions
          nothingFoundMessage="No such group"
        />
        {/* Why openBIS refused the last change. */}
        <SettingsFailure failure={failure} />
      </Stack>
    );
  if (stored.length === 0) return null;
  return (
    <Group gap={4}>
      <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
        Type groups:{" "}
        {stored.map((code, index) => (
          <Fragment key={code}>
            {index > 0 && ", "}
            <Anchor component={Link} href={typesOfGroupHref(code)} inherit>
              {code}
            </Anchor>
          </Fragment>
        ))}
      </Text>
    </Group>
  );
}
