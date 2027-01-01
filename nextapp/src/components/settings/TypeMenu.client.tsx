"use client";

import { ActionIcon, Menu, Text } from "@mantine/core";
import { IconDots, IconTrash } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface TypeMenuProps {
  code: string;
  /** Why it cannot be deleted, e.g. `3 types have it`; without it, it can. */
  blockedBy?: string;
  onDelete: () => void;
  /** More items, before the deletion. */
  children?: ReactNode;
}

/** Menu with what an administrator seldom does to a type or property type. */
export function TypeMenu({
  code,
  blockedBy,
  onDelete,
  children,
}: TypeMenuProps) {
  return (
    <Menu position="bottom-end" keepMounted={false}>
      <Menu.Target>
        <ActionIcon
          variant="default"
          size="input-sm"
          aria-label={`Actions for ${code}`}
        >
          <IconDots size={18} aria-hidden />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown maw={280}>
        {children}
        <Menu.Item
          color="danger"
          leftSection={<IconTrash size={16} aria-hidden />}
          disabled={blockedBy !== undefined}
          onClick={onDelete}
        >
          Delete
          {/* The reason, as a disabled item alone explains nothing. */}
          {blockedBy && (
            <Text size="xs" c="dimmed">
              Not possible: {blockedBy}
            </Text>
          )}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
