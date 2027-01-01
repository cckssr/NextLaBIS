"use client";

import { Button, Group, Text } from "@mantine/core";
import { IconFolderSymlink, IconTrash } from "@tabler/icons-react";

import classes from "./FileSelectionBar.module.css";

export interface FileSelectionBarProps {
  /** How many files and folders are selected. */
  count: number;
  /** While they are deleted: how many are in the trash already. */
  deleted?: number | null;
  onMove: () => void;
  /** Moves them to the trash. */
  onDelete: () => void;
  onClear: () => void;
}

/**
 * What can be done with the selected files and folders, below their table. At
 * the left, because notifications cover the right corner.
 */
export function FileSelectionBar({
  count,
  deleted = null,
  onMove,
  onDelete,
  onClear,
}: FileSelectionBarProps) {
  const isDeleting = deleted !== null;
  const button = { size: "xs", variant: "default" } as const;
  return (
    <Group className={classes.bar} gap="xs">
      <Text size="sm" role="status" me="xs">
        {isDeleting ? `${deleted} of ${count} deleted` : `${count} selected`}
      </Text>
      <Button
        {...button}
        leftSection={<IconFolderSymlink size={16} aria-hidden />}
        onClick={onMove}
        disabled={isDeleting}
      >
        Move
      </Button>
      <Button
        {...button}
        c="danger"
        leftSection={<IconTrash size={16} aria-hidden />}
        onClick={onDelete}
        loading={isDeleting}
      >
        Delete
      </Button>
      <Button {...button} onClick={onClear} disabled={isDeleting}>
        Clear
      </Button>
    </Group>
  );
}
