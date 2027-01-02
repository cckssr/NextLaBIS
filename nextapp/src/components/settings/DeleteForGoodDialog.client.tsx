"use client";

import { Alert, List, Modal, Stack, Text, TextInput } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useState } from "react";

import {
  describeContents,
  getCode,
  getEntryName,
  type DeleteForGood,
  type TrashEntry,
} from "@/lib/trash/trash";
import { formatCount } from "@/lib/utils/pluralize";
import { SettingsFormFooter } from "./SettingsFormFooter.client";

export interface DeleteForGoodDialogProps {
  /** What the user has selected. */
  entries: readonly TrashEntry[];
  /** The whole trash, to name what belongs to the selected entries. */
  all: readonly TrashEntry[];
  opened: boolean;
  onClose: () => void;
  onDelete: DeleteForGood;
  /** Gets everything that was deleted. */
  onDone: (deleted: readonly TrashEntry[]) => void;
}

/** More would push the buttons out of sight. */
const MAX_LISTED = 8;

/** Names of some entries, each with what goes along. */
function EntryNames({ entries }: { entries: readonly TrashEntry[] }) {
  const hiddenCount = entries.length - MAX_LISTED;
  return (
    <List size="sm" style={{ overflowWrap: "anywhere" }}>
      {entries.slice(0, MAX_LISTED).map((entry) => {
        const contents = describeContents(entry);
        return (
          <List.Item key={entry.id}>
            {getEntryName(entry)}
            {contents && `, with ${contents}`}
          </List.Item>
        );
      })}
      {hiddenCount > 0 && <List.Item>{hiddenCount} more</List.Item>}
    </List>
  );
}

/** Mounted with the dialog, so that it starts anew each time. */
function DeleteForm({
  entries,
  all,
  onClose,
  onDelete,
  onDone,
}: Omit<DeleteForGoodDialogProps, "opened">) {
  // What openBIS wants to delete first; the user has not selected it.
  const [added, setAdded] = useState<readonly TrashEntry[]>([]);
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<{ text: string; code?: string }>();

  const deleted = [...entries, ...added];
  const count = deleted.reduce((sum, entry) => sum + entry.deleted.length, 0);
  const expected = count === 1 ? getCode(deleted[0].deleted[0]) : String(count);
  const isReady = typed.trim().toUpperCase() === expected.toUpperCase();

  async function handleSubmit() {
    if (!isReady || sending) return;
    setSending(true);
    setFailure(undefined);
    const result = await onDelete(...deleted.map(({ id }) => id));
    if (result.ok) return onDone(deleted);
    setSending(false);

    const blockedBy = result.blockedBy ?? [];
    const found = all.filter(({ id }) => blockedBy.includes(id));
    if (blockedBy.length > 0 && found.length === blockedBy.length) {
      setAdded([...added, ...found]);
      setTyped("");
      return;
    }
    setFailure({
      text:
        blockedBy.length > 0
          ? "Something in the trash that belongs to it is not in your list. Load the page again, or ask an administrator of the server."
          : result.error,
      code: result.errorCode,
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <Stack>
        {/* What happens; there is no way back. */}
        <Alert
          color="warning"
          icon={<IconAlertTriangle aria-hidden />}
          title="This cannot be undone"
        >
          openBIS deletes everything listed here, with its values and files.
        </Alert>
        <EntryNames entries={entries} />
        {/* What openBIS has named after the first try. */}
        {added.length > 0 && (
          <div role="alert">
            <Text size="sm" fw={500} mb="xs">
              Nothing is deleted yet. This belongs to it and has to go as well:
            </Text>
            <EntryNames entries={added} />
          </div>
        )}
        {/* Typing takes longer than a click by mistake. */}
        <TextInput
          label={
            count === 1
              ? `Type the code ${expected} to confirm`
              : `Type the number of deleted entities, ${expected}, to confirm`
          }
          styles={{ label: { overflowWrap: "anywhere" } }}
          value={typed}
          onChange={(event) => setTyped(event.currentTarget.value)}
          disabled={sending}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
        />
        <SettingsFormFooter
          action="Delete for good"
          isDangerous
          sending={sending}
          disabled={!isReady}
          failure={failure}
          onCancel={onClose}
        />
      </Stack>
    </form>
  );
}

/**
 * Asks before something in the trash is deleted for good. If other entries
 * belong to it, the dialog names them and asks again.
 */
export function DeleteForGoodDialog({
  opened,
  onClose,
  ...form
}: DeleteForGoodDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Delete ${formatCount(form.entries.length, "entry", "entries")} for good`}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <DeleteForm {...form} onClose={onClose} />
    </Modal>
  );
}
