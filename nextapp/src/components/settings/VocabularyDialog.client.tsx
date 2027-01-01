"use client";

import { Modal } from "@mantine/core";

import {
  VocabularyForm,
  type VocabularyFormProps,
} from "./VocabularyForm.client";

export interface VocabularyDialogProps extends Omit<
  VocabularyFormProps,
  "onCancel"
> {
  opened: boolean;
  onClose: () => void;
}

/** Form for a new vocabulary, or for the settings of one. */
export function VocabularyDialog({
  opened,
  onClose,
  ...form
}: VocabularyDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={form.stored ? `Settings of ${form.stored.code}` : "New vocabulary"}
      closeOnClickOutside={false}
      closeOnEscape={false}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <VocabularyForm {...form} onCancel={onClose} />
    </Modal>
  );
}
