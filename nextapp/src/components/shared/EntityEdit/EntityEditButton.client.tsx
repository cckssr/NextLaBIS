"use client";

import { Button, Group, Text } from "@mantine/core";
import { IconLock, IconPencil } from "@tabler/icons-react";

import { useEntityEdit } from "./entityEditContext";

export interface EntityEditButtonProps {
  /**
   * A second, smaller button of the same page. The focus never returns to it,
   * and it says nothing about a frozen entity.
   */
  secondary?: boolean;
}

/**
 * Starts the edit mode of the page
 * ([Shared/EntityEdit/EntityEditProvider](?path=/docs/shared-entityedit-entityeditprovider--docs)).
 * Says so if the entity is frozen, and shows nothing in edit mode.
 */
export function EntityEditButton({ secondary = false }: EntityEditButtonProps) {
  const { mode, frozen, locked, reloading, startEditing, editButtonRef } =
    useEntityEdit();
  if (secondary && frozen) return null;
  if (frozen) {
    return (
      <Group gap="xs" wrap="nowrap" c="dimmed">
        <IconLock size={16} aria-hidden style={{ flexShrink: 0 }} />
        <Text size="sm">Frozen in openBIS, cannot be edited.</Text>
      </Group>
    );
  }
  if (mode === "edit") return null;
  return (
    <Button
      ref={secondary ? undefined : editButtonRef}
      size={secondary ? "xs" : undefined}
      variant="default"
      leftSection={<IconPencil size={16} aria-hidden />}
      disabled={locked}
      // Not `disabled`, which would take the focus away.
      aria-disabled={reloading || undefined}
      data-disabled={reloading || undefined}
      onClick={reloading ? undefined : startEditing}
    >
      Edit
    </Button>
  );
}
