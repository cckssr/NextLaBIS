"use client";

import { Button, Group, Modal, Text } from "@mantine/core";

import { formatCount } from "@/lib/utils/pluralize";
import type { EntityEditBackup } from "./entityEditContext";
import { useLeaveGuard } from "./useLeaveGuard";

export interface EntityLeaveGuardProps {
  /** Number of unsaved changes; without any, leaving is free. */
  changeCount: number;
  /** Whether the changes would still be there afterwards. */
  backup: EntityEditBackup;
  /**
   * The page has a tab that brings the changes back, so moving inside the app
   * is free. @default false
   */
  comesBack?: boolean;
}

const BACKUP_TEXT: Record<EntityEditBackup, string> = {
  // The backup may follow a moment later, so nothing is promised.
  none: "",
  pending: "",
  kept: " This browser keeps unsaved changes: you can restore them when you open this page again.",
  failed: " There is no local backup, so leaving loses what you changed.",
};

/**
 * Asks before the user leaves the page with unsaved changes, and says whether
 * they will still be there: links and the browser's back button open this
 * dialog, reloading and closing the tab the browser's own.
 */
export function EntityLeaveGuard({
  changeCount,
  backup,
  comesBack = false,
}: EntityLeaveGuardProps) {
  const { asking, stay, leave } = useLeaveGuard(changeCount > 0, {
    allowInsideApp: comesBack,
  });

  return (
    <Modal
      opened={asking}
      onClose={stay}
      title="Leave without saving?"
      centered
      closeButtonProps={{ "aria-label": "Stay on this page" }}
    >
      {/* What would be lost, and whether it could be restored. */}
      <Text size="sm">
        You have {formatCount(changeCount, "unsaved change")}.
        {BACKUP_TEXT[backup]}
      </Text>
      {/* Staying is the default. */}
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={leave}>
          Leave
        </Button>
        <Button onClick={stay} data-autofocus>
          Stay
        </Button>
      </Group>
    </Modal>
  );
}
