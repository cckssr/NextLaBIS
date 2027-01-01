"use client";

import { Button, Group, Modal, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";

import type { FileChangeResult } from "@/lib/files/fileChanges";
import { parentFolder, TOP_FOLDER } from "@/lib/files/fileTree";
import { describePaths, findMoveTargets } from "@/lib/files/severalFiles";

export interface MoveFileDialogProps {
  opened: boolean;
  onClose: () => void;
  /** The files and folders to move, at least one. */
  paths: readonly string[];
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
  paths,
  folders,
  onMove,
}: Omit<MoveFileDialogProps, "opened">) {
  const [folder, setFolder] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const options = findMoveTargets(paths, folders).map((target) => ({
    value: target || TOP_VALUE,
    label: target.slice(1) || "Top level",
  }));
  const [place, ...otherPlaces] = new Set(paths.map(parentFolder));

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
          {describePaths(paths)} {paths.length === 1 ? "is" : "are"}{" "}
          {otherPlaces.length > 0
            ? "in different folders"
            : place
              ? `in ${place.slice(1)}`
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

/** Moves files and folders to another folder of the same entity. */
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
