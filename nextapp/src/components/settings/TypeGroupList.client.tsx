"use client";

import { Button, Group, Menu, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPencil, IconPlus } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { LOCK_LABELS, type TypeGroup } from "@/lib/masterdata/typeGroups";
import { typesOfGroupHref } from "@/lib/masterdata/typeHref";
import {
  requestNewTypeGroup,
  requestTypeGroupChange,
  requestTypeGroupDeletion,
} from "@/lib/masterdata/typeRequests";
import { formatCount } from "@/lib/utils/pluralize";
import { DeleteTypeDialog } from "./DeleteTypeDialog.client";
import { TypeGroupDialog } from "./TypeGroupDialog.client";
import { TypeMenu } from "./TypeMenu.client";

export interface TypeGroupListProps {
  groups: readonly TypeGroup[];
  /** Codes of all object types, to choose from. */
  typeCodes: readonly string[];
  /** The user is an administrator of the server. @default false */
  canManage?: boolean;
  /** By default the server does all three. */
  onCreate?: typeof requestNewTypeGroup;
  onChange?: typeof requestTypeGroupChange;
  onDelete?: typeof requestTypeGroupDeletion;
}

/** All groups of object types. */
export function TypeGroupList({
  groups,
  typeCodes,
  canManage = false,
  onCreate = requestNewTypeGroup,
  onChange = requestTypeGroupChange,
  onDelete = requestTypeGroupDeletion,
}: TypeGroupListProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"form" | "delete" | null>(null);
  /** What the dialog is about, also while it closes; none for a new group. */
  const [chosen, setChosen] = useState<TypeGroup>();
  const close = () => setDialog(null);

  function open(name: "form" | "delete", group?: TypeGroup) {
    setChosen(group);
    setDialog(name);
  }

  function finish(message: string) {
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message,
    });
    close();
    router.refresh();
  }

  const columns: ColumnDef[] = [
    { key: "code", label: "Code", linkKey: "href" },
    {
      key: "typeCount",
      label: "Object types",
      width: "60%",
      render: (row) => (
        <Text size="sm" style={{ overflowWrap: "anywhere" }} lineClamp={2}>
          {String(row.types)}
        </Text>
      ),
    },
  ];
  if (canManage)
    columns.push({
      key: "actions",
      label: "Actions",
      hiddenLabel: true,
      sortable: false,
      minWidth: 60,
      render: (row) => {
        const group = groups.find(({ code }) => code === row.code);
        if (!group) return null;
        if (group.lockedBecause)
          return (
            <Text size="xs" c="dimmed">
              {LOCK_LABELS[group.lockedBecause]}
            </Text>
          );
        return (
          <Group justify="flex-end">
            <TypeMenu code={group.code} onDelete={() => open("delete", group)}>
              <Menu.Item
                leftSection={<IconPencil size={16} aria-hidden />}
                onClick={() => open("form", group)}
              >
                Edit
              </Menu.Item>
            </TypeMenu>
          </Group>
        );
      },
    });

  const rows = groups.map((group) => ({
    code: group.code,
    href: typesOfGroupHref(group.code),
    typeCount: group.typeCodes.length,
    types: group.typeCodes.join(", ") || "None yet",
  }));

  return (
    <Stack gap="md">
      {/* What the list shows, and a new one. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Groups of object types
        </Title>
        {canManage && (
          <Button
            leftSection={<IconPlus size={16} aria-hidden />}
            onClick={() => open("form")}
          >
            New group
          </Button>
        )}
      </Group>
      <SortableTable
        data={rows}
        columns={columns}
        rowKey="code"
        showSearch={false}
        emptyMessage="There are no groups yet"
      />
      {canManage && (
        <>
          {/* Form for a new group, or for one that exists. */}
          <TypeGroupDialog
            group={chosen}
            typeCodes={typeCodes}
            opened={dialog === "form"}
            onClose={close}
            onCreate={onCreate}
            onChange={onChange}
            onDone={(code) =>
              finish(chosen ? `${code} saved` : `${code} created`)
            }
          />
          {/* Question before the deletion. */}
          {chosen && (
            <DeleteTypeDialog
              name="group"
              code={chosen.code}
              hint={
                chosen.typeCodes.length > 0
                  ? `Its ${formatCount(chosen.typeCodes.length, "object type")} will stay, without this group.`
                  : undefined
              }
              opened={dialog === "delete"}
              onClose={close}
              onDelete={() => onDelete(chosen.code)}
              onDone={() => finish(`${chosen.code} deleted`)}
            />
          )}
        </>
      )}
    </Stack>
  );
}
