"use client";

import { Alert, Modal, Stack, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface DeleteTypeDialogProps {
  /** What is deleted, e.g. `property type`. */
  name: string;
  code: string;
  /** What is lost or kept with it. */
  hint?: string;
  opened: boolean;
  onClose: () => void;
  onDelete: () => Promise<TypeChangeResult>;
  onDone: () => void;
}

function DeleteForm({
  name,
  code,
  hint,
  onClose,
  onDelete,
  onDone,
}: Omit<DeleteTypeDialogProps, "opened">) {
  const { submit, sending, failure } = useSettingsForm({
    initial: {},
    check: () => ({}),
    onSubmit: onDelete,
    onDone,
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Stack>
        {/* What happens; there is no way back. */}
        <Alert
          color="warning"
          icon={<IconAlertTriangle aria-hidden />}
          title="This cannot be undone"
        >
          openBIS does not move this {name} to the trash.
        </Alert>
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          Delete {code}? {hint}
        </Text>
        <SettingsFormFooter
          action="Delete for good"
          isDangerous
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Asks before a type or property type that nothing uses is deleted. */
export function DeleteTypeDialog({
  opened,
  onClose,
  ...form
}: DeleteTypeDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Delete ${form.name}`}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <DeleteForm {...form} onClose={onClose} />
    </Modal>
  );
}
