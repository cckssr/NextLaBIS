"use client";

import { ActionIcon, Anchor, Select, Text, Tooltip } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { RightsPill } from "@/components/shared/RightsPill/RightsPill";
import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import {
  formatScope,
  getRoleChoices,
  granteeHref,
  isOwnRole,
  ROLE_LABELS,
} from "@/lib/access/access";
import {
  requestNewRole,
  requestRoleRemoval,
} from "@/lib/access/accessRequests";
import type {
  AssignableRole,
  NewRole,
  RoleEntry,
  UserGroup,
} from "@/lib/access/model";
import { ConfirmDialog } from "./ConfirmDialog.client";
import { SettingsFailure } from "./SettingsFailure.client";
import { useInstantChange } from "./useInstantChange";

const PHONE = "(max-width: 47.99em)";

/** What a table of roles needs to change them. */
export interface RoleChangeProps {
  /** By default the server does both. */
  onAssign?: typeof requestNewRole;
  onRemove?: typeof requestRoleRemoval;
}

export interface RoleTableProps extends RoleChangeProps {
  roles: readonly RoleEntry[];
  /** @default false */
  canManage?: boolean;
  /** Asks before this user changes an own role, or one of an own group. */
  currentUserId?: string;
  /** All groups, to find those of the user. */
  groups?: readonly UserGroup[] | null;
  /** Column that would say the same in every row. */
  hiddenColumn?: "grantee" | "scope";
  /** Names the list: with another one, the first page is shown again. */
  listKey?: string;
}

/** Who has which role for what. An administrator changes them in the rows. */
export function RoleTable({
  roles,
  canManage = false,
  currentUserId,
  groups = null,
  hiddenColumn,
  listKey,
  onAssign = requestNewRole,
  onRemove = requestRoleRemoval,
}: RoleTableProps) {
  // Phones have no room for three columns: the scope goes below the name.
  const isNarrow = useMediaQuery(PHONE) && hiddenColumn === undefined;
  const { change, failure, isPending } = useInstantChange();
  const [asking, setAsking] = useState<{
    entry: RoleEntry;
    role?: AssignableRole;
  } | null>(null);
  const byId = new Map(roles.map((role) => [role.id, role]));
  const entryOf = (id: unknown) => byId.get(String(id));
  const isOwn = (entry: RoleEntry) => isOwnRole(entry, currentUserId, groups);

  /** Replaces the role, or removes it without a new one. */
  function apply({ entry, role }: { entry: RoleEntry; role?: AssignableRole }) {
    const { id, granteeName: subject } = entry;
    const stored = toNewRole(entry);
    return change({
      subject,
      ...(role
        ? {
            send: () => onAssign({ ...stored, role }, id),
            done: `${subject} is now ${ROLE_LABELS[role].toLowerCase()}`,
            undo: (newId: string) => onAssign(stored, newId),
          }
        : {
            send: () => onRemove(id),
            done: `${subject} no longer has the role ${ROLE_LABELS[entry.role].toLowerCase()}`,
            undo: () => onAssign(stored),
          }),
      // Nobody can undo it who has lost the right to.
      ...(isOwn(entry) && { undo: undefined }),
    });
  }

  /** Asks first if somebody could be locked out. */
  const start = (next: { entry: RoleEntry; role?: AssignableRole }) =>
    isOwn(next.entry) || next.entry.role === "ETL_SERVER"
      ? setAsking(next)
      : void apply(next);

  const columns: ColumnDef[] = [
    {
      key: "grantee",
      label: isNarrow ? "Name" : "User or group",
      linkKey: "href",
      ...(isNarrow && {
        minWidth: 90,
        render: (row) => (
          <div style={{ overflowWrap: "anywhere" }}>
            <Anchor component={Link} href={String(row.href)} inherit fw={500}>
              {String(row.grantee)}
            </Anchor>
            <Text size="xs" c="dimmed">
              {String(row.scope)}
            </Text>
          </div>
        ),
      }),
    },
    { key: "scope", label: "Applies to" },
    {
      key: "roleLabel",
      label: "Role",
      ...(isNarrow ? { minWidth: 150 } : { width: 220 }),
      render: (row) => {
        const entry = entryOf(row.id);
        if (!entry) return null;
        if (!canManage) return <RightsPill role={entry.role} />;
        return (
          <Select
            size="xs"
            aria-label={`Role of ${entry.granteeName} for ${formatScope(entry.scope)}`}
            data={getRoleChoices(entry.scope).map((value) => ({
              value,
              label: ROLE_LABELS[value],
            }))}
            value={entry.role}
            allowDeselect={false}
            disabled={isPending}
            onChange={(value) =>
              value &&
              value !== entry.role &&
              start({ entry, role: value as AssignableRole })
            }
          />
        );
      },
    },
    ...(canManage
      ? [
          {
            key: "id",
            label: "Remove",
            hiddenLabel: true,
            sortable: false,
            sticky: true,
            minWidth: 48,
            render: (row: { id?: unknown }) => {
              const entry = entryOf(row.id);
              if (!entry) return null;
              const label = `Remove ${entry.granteeName} from ${formatScope(entry.scope)}`;
              return (
                <Tooltip label="Remove the role">
                  <ActionIcon
                    variant="subtle"
                    color="danger"
                    aria-label={label}
                    disabled={isPending}
                    onClick={() => start({ entry })}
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
    <>
      {/* Why openBIS refused the last change. */}
      <SettingsFailure failure={failure} />
      <SortableTable
        data={roles.map((entry) => ({
          id: entry.id,
          grantee:
            entry.granteeName === entry.grantee.id
              ? entry.grantee.id
              : `${entry.granteeName} (${entry.grantee.id})`,
          href: granteeHref(entry.grantee),
          scope: formatScope(entry.scope),
          roleLabel: ROLE_LABELS[entry.role],
        }))}
        columns={columns.filter(
          ({ key }) => key !== (isNarrow ? "scope" : hiddenColumn),
        )}
        rowKey="id"
        horizontalSpacing={isNarrow ? "xs" : undefined}
        showSearch={false}
        pageSize={100}
        listKey={listKey}
        emptyMessage="No roles"
      />
      {/* What can go wrong with the change. */}
      <ConfirmDialog
        title={asking?.role ? "Change role" : "Remove role"}
        action={asking?.role ? "Change role" : "Remove role"}
        opened={asking !== null}
        onClose={() => setAsking(null)}
        onConfirm={async () => {
          if (asking) await apply(asking);
          return { ok: true, code: "" };
        }}
        onDone={() => setAsking(null)}
      >
        {asking?.entry.role === "ETL_SERVER" &&
          `A data store may sign in as ${asking.entry.granteeName}, and could no longer serve files. `}
        {asking &&
          isOwn(asking.entry) &&
          `${asking.entry.grantee.kind === "GROUP" ? `You are in the group ${asking.entry.grantee.id}. ` : ""}You can lose access yourself, and then only another administrator can give it back.`}
      </ConfirmDialog>
    </>
  );
}

const toNewRole = ({ grantee, scope, role }: RoleEntry): NewRole => ({
  grantee,
  scope,
  role: role as AssignableRole,
});
