"use client";

import { Button, Group, Modal, Stack, TextInput } from "@mantine/core";
import { useState } from "react";

import type { FileChangeResult } from "@/lib/files/fileChanges";
import { findNameError } from "@/lib/files/uploadItems";
import { afterPointerPress } from "@/components/properties/base/afterPointerPress";

export interface FileNameDialogProps {
  opened: boolean;
  onClose: () => void;
  /** Says what gets the name, e.g. `Rename file`. */
  title: string;
  /** Text of the button that saves. */
  action: string;
  /** Name it has now. @default "" */
  name?: string;
  /** Names of the files and folders next to it. */
  taken: readonly string[];
  onSave: (name: string) => Promise<FileChangeResult>;
}

/** Mounted with the dialog, so that it starts anew each time. */
function NameForm({
  onClose,
  action,
  name = "",
  taken,
  onSave,
}: Omit<FileNameDialogProps, "opened" | "title">) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // macOS writes accents as characters of their own, which AFS refuses.
  const next = value.normalize("NFC");

  function check(): string | null {
    if (next === "") return "Enter a name";
    if (next === name) return null;
    if (taken.includes(next))
      return "There is a file or folder with this name already";
    return findNameError(next, "ENTITY");
  }

  async function handleSubmit() {
    if (sending) return;
    const refused = check();
    setError(refused);
    if (refused) return;
    if (next === name) return onClose();
    setSending(true);
    const result = await onSave(next);
    if (result.ok) return onClose();
    setSending(false);
    setError(result.error);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <Stack>
        <TextInput
          label="Name"
          value={value}
          onChange={(event) => {
            setValue(event.currentTarget.value);
            setError(null);
          }}
          // An empty field says nothing until it is sent.
          onBlur={() => afterPointerPress(() => value && setError(check()))}
          // Without the extension, which rarely changes.
          onFocus={({ currentTarget }) => {
            const dot = value.lastIndexOf(".");
            currentTarget.setSelectionRange(0, dot > 0 ? dot : value.length);
          }}
          error={error}
          disabled={sending}
          data-autofocus
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button type="submit" loading={sending}>
            {action}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/** Asks for the name of a new folder, or for a new name of a file or folder. */
export function FileNameDialog({
  opened,
  onClose,
  title,
  ...form
}: FileNameDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <NameForm {...form} onClose={onClose} />
    </Modal>
  );
}
