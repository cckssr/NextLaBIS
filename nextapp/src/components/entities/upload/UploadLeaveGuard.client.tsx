"use client";

import { Button, Group, Modal, Text } from "@mantine/core";

import { useLeaveGuard } from "@/components/shared/EntityEdit/useLeaveGuard";

export interface UploadLeaveGuardProps {
  /** Files are being sent. */
  active: boolean;
}

/**
 * Asks before the user leaves the page while files are sent, because that stops
 * the upload. Like
 * [EntityLeaveGuard](?path=/docs/shared-entityedit-entityleaveguard--docs) for
 * unsaved changes.
 */
export function UploadLeaveGuard({ active }: UploadLeaveGuardProps) {
  const { asking, stay, leave } = useLeaveGuard(active, {
    allowInsideApp: false,
  });
  return (
    <Modal
      opened={asking}
      onClose={stay}
      title="Stop the upload?"
      centered
      closeButtonProps={{ "aria-label": "Stay on this page" }}
    >
      <Text size="sm">
        Files are still being uploaded. If you leave this page, the upload
        stops. Files that have arrived completely stay.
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
