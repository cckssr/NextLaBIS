"use client";

import { Button, Group, Modal, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";

import { isPossibleMove, type FileChangeResult } from "@/lib/files/fileChanges";
import { nameOf, parentFolder, TOP_FOLDER } from "@/lib/files/fileTree";

export interface MoveFileDialogProps {
  opened: boolean;
  onClose: () => void;
  /** The file or folder to move. */
  path: string;
  /** All folders of the entity, without the top level. */
  folders: readonly string[];
  /** @param folder Where it goes, `""` for the top level */
  onMove: (folder: string) => Promise<FileChangeResult>;
}

/** A `Select` has no empty value. */
const TOP_VALUE = "/";

/** Mounted with the dialog, so that it starts anew each time. */
function MoveForm({
  onClose,
  path,
  folders,
  onMove,
}: Omit<MoveFileDialogProps, "opened">) {
  const [folder, setFolder] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Not where it is, and for a folder not into itself.
  const options = [TOP_FOLDER, ...folders]
    .filter((target) => isPossibleMove(path, `${target}/${nameOf(path)}`))
    .filter((target) => target !== path)
    .map((target) => ({
      value: target || TOP_VALUE,
      label: target.slice(1) || "Top level",
    }));

  async function handleSubmit() {
    if (!folder || sending) return;
    setSending(true);
    setError(null);
    const result = await onMove(folder === TOP_VALUE ? TOP_FOLDER : folder);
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
        {/* What is moved, and where it is now. */}
        <Text size="sm" style={{ overflowWrap: "anywhere" }}>
          {nameOf(path)} is{" "}
          {parentFolder(path)
            ? `in ${parentFolder(path).slice(1)}`
            : "at the top level"}
          .
        </Text>
        {options.length > 0 ? (
          <Select
            label="New folder"
            placeholder="Choose a folder"
            data={options}
            value={folder}
            onChange={setFolder}
            error={error}
            disabled={sending}
            searchable
            nothingFoundMessage="No folder found"
          />
        ) : (
          <Text size="sm">There is no other folder. Create one first.</Text>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button type="submit" loading={sending} disabled={!folder}>
            Move
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/** Moves a file or a folder to another folder of the same entity. */
export function MoveFileDialog({
  opened,
  onClose,
  ...form
}: MoveFileDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Move to another folder"
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <MoveForm {...form} onClose={onClose} />
    </Modal>
  );
}
