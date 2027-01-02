"use client";

import { Modal, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { SettingsFormFooter } from "./SettingsFormFooter.client";
import { useSettingsForm } from "./useSettingsForm";

export interface ConfirmDialogProps {
  title: string;
  /** What will happen. */
  children: ReactNode;
  /** What the button does, e.g. `Deactivate`. */
  action: string;
  /** @default true */
  isDangerous?: boolean;
  opened: boolean;
  onClose: () => void;
  onConfirm: () => Promise<TypeChangeResult>;
  onDone: () => void;
}

function ConfirmForm({
  children,
  action,
  isDangerous = true,
  onClose,
  onConfirm,
  onDone,
}: Omit<ConfirmDialogProps, "opened" | "title">) {
  const { submit, sending, failure } = useSettingsForm({
    initial: {},
    check: () => ({}),
    onSubmit: onConfirm,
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
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          {children}
        </Text>
        <SettingsFormFooter
          action={action}
          isDangerous={isDangerous}
          sending={sending}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/** Asks before something that is hard to take back. */
export function ConfirmDialog({
  opened,
  title,
  onClose,
  ...form
}: ConfirmDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <ConfirmForm {...form} onClose={onClose} />
    </Modal>
  );
}
