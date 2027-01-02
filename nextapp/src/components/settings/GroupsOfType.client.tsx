"use client";

import { Anchor, Group, MultiSelect, Text } from "@mantine/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";

import {
  groupsOfType,
  toMembershipChange,
  type TypeGroup,
} from "@/lib/masterdata/typeGroups";
import { typesOfGroupHref } from "@/lib/masterdata/typeHref";
import { requestGroupsOfType } from "@/lib/masterdata/typeRequests";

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
  const router = useRouter();
  const stored = groupsOfType(groups, typeCode);
  /** What is being saved, until the page has it. */
  const [sent, setSent] = useState<string[] | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string>();
  const chosen = sent ?? stored;

  async function change(next: string[]) {
    setSent(next);
    setError(undefined);
    try {
      const result = await onChange(typeCode, toMembershipChange(stored, next));
      if (!result.ok)
        setError(result.formError ?? "The server refused the change.");
    } catch {
      setError("The server did not answer. Load the page again.");
    }
    startRefresh(() => {
      router.refresh();
      setSent(null);
    });
  }

  if (groups.length === 0) return null;
  if (canEdit)
    return (
      <MultiSelect
        label="Groups"
        placeholder={chosen.length === 0 ? "In no group" : undefined}
        // openBIS could not save these.
        data={groups.map(({ code, lockedBecause }) => ({
          value: code,
          label: code,
          disabled: lockedBecause !== undefined,
        }))}
        value={chosen}
        onChange={change}
        error={error}
        disabled={sent !== null || refreshing}
        searchable
        hidePickedOptions
        nothingFoundMessage="No such group"
        maw={480}
      />
    );
  if (stored.length === 0) return null;
  return (
    <Group gap={4}>
      <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
        Groups:{" "}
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
