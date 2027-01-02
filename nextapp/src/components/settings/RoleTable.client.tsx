"use client";

import { ActionIcon, Alert, Select, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconX } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { RightsPill } from "@/components/shared/RightsPill/RightsPill";
import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import {
  formatScope,
  getRoleChoices,
  granteeHref,
  ROLE_LABELS,
} from "@/lib/access/access";
import {
  requestNewRole,
  requestRoleRemoval,
} from "@/lib/access/accessRequests";
import type { AssignableRole, NewRole, RoleEntry } from "@/lib/access/model";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { ConfirmDialog } from "./ConfirmDialog.client";
import { UndoNotice } from "./UndoNotice.client";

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
  /** Asks before this user changes an own role. */
  currentUserId?: string;
  /** Column that would say the same in every row. */
  hiddenColumn?: "grantee" | "scope";
}

/** How long a change can be undone, in ms. */
const UNDO_TIME = 10_000;

/** Who has which role for what. An administrator changes them in the rows. */
export function RoleTable({
  roles,
  canManage = false,
  currentUserId,
  hiddenColumn,
  onAssign = requestNewRole,
  onRemove = requestRoleRemoval,
}: RoleTableProps) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  // A changed role has a new id, so the old rows must not be used any more.
  const [refreshing, startRefresh] = useTransition();
  const isPending = sending || refreshing;
  const [asking, setAsking] = useState<{
    entry: RoleEntry;
    role?: AssignableRole;
  } | null>(null);
  const [error, setError] = useState<string>();
  const entryOf = (id: unknown) => roles.find((role) => role.id === id);

  const refresh = () => startRefresh(() => router.refresh());
  const isOwn = ({ grantee }: RoleEntry) =>
    grantee.kind === "USER" && grantee.id === currentUserId;

  async function change(
    { granteeName }: RoleEntry,
    send: () => Promise<TypeChangeResult>,
    text: string,
    undo?: () => Promise<TypeChangeResult>,
  ) {
    setSending(true);
    setError(undefined);
    try {
      const result = await send();
      if (result.ok) {
        notifications.show({
          icon: <IconCheck size={18} aria-hidden />,
          color: "success",
          autoClose: undo ? UNDO_TIME : undefined,
          message: undo ? (
            <UndoNotice
              text={text}
              onUndo={async () => {
                const undone = await undo();
                if (undone.ok) refresh();
                return undone;
              }}
            />
          ) : (
            text
          ),
        });
        refresh();
      } else setError(`${granteeName}: ${result.formError}`);
    } catch {
      setError("The server did not answer. Load the page again.");
    }
    setSending(false);
  }

  /** Replaces the role, or removes it without a new one. */
  function apply({ entry, role }: { entry: RoleEntry; role?: AssignableRole }) {
    return role
      ? change(
          entry,
          () => onAssign({ ...toNewRole(entry), role }, entry.id),
          `${entry.granteeName} is now ${ROLE_LABELS[role].toLowerCase()}`,
        )
      : change(
          entry,
          () => onRemove(entry.id),
          `${entry.granteeName} no longer has the role ${ROLE_LABELS[entry.role].toLowerCase()}`,
          () => onAssign(toNewRole(entry)),
        );
  }

  const columns: ColumnDef[] = [
    {
      key: "grantee",
      label: "User or group",
      linkKey: "href",
    },
    { key: "scope", label: "Applies to" },
    {
      key: "roleLabel",
      label: "Role",
      width: 220,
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
              (isOwn(entry) ? setAsking : apply)({
                entry,
                role: value as AssignableRole,
              })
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
                    onClick={() =>
                      (isOwn(entry) ? setAsking : apply)({ entry })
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
    <>
      {/* Why openBIS refused the last change. */}
      {error && (
        <Alert color="danger" role="alert" mb="xs">
          {error}
        </Alert>
      )}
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
        columns={columns.filter(({ key }) => key !== hiddenColumn)}
        rowKey="id"
        showSearch={false}
        emptyMessage="No roles"
      />
      {/* Nobody can undo it who has lost the right to. */}
      <ConfirmDialog
        title="Change your own role"
        action={asking?.role ? "Change role" : "Remove role"}
        opened={asking !== null}
        onClose={() => setAsking(null)}
        onConfirm={async () => {
          if (asking) await apply(asking);
          return { ok: true, code: "" };
        }}
        onDone={() => setAsking(null)}
      >
        You can lose access yourself, and then only another administrator can
        give it back.
      </ConfirmDialog>
    </>
  );
}

const toNewRole = ({ grantee, scope, role }: RoleEntry): NewRole => ({
  grantee,
  scope,
  role: role as AssignableRole,
});
