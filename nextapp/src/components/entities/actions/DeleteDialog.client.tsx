"use client";

import {
  Alert,
  Button,
  Group,
  List,
  Modal,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useState } from "react";

import { isDeletedForGood } from "@/lib/entities/deletion";
import type { DeletionResult } from "@/lib/entities/entityActions";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { ActionError, type ActionErrorProps } from "./ActionError.client";

export interface DeleteDialogProps {
  entity: OpenbisEntity;
  /** What goes to the trash with it, e.g. `3 datasets`. */
  contents?: readonly string[];
  opened: boolean;
  onClose: () => void;
  onDelete: (reason: string) => Promise<DeletionResult>;
}

/** Mounted with the dialog, so that it starts anew each time. */
function DeleteForm({
  entity,
  contents = [],
  onClose,
  onDelete,
}: Omit<DeleteDialogProps, "opened">) {
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<ActionErrorProps["failure"]>(null);

  const isFinal = isDeletedForGood(entity.kind);
  const kindLabel = ENTITY_KIND_LABELS[entity.kind].toLowerCase();
  const isReady =
    reason.trim() !== "" &&
    (!isFinal || code.trim().toUpperCase() === entity.code.toUpperCase());

  async function handleSubmit() {
    if (!isReady || sending) return;
    setSending(true);
    setFailure(null);
    const result = await onDelete(reason.trim());
    if (result.ok) return onClose();
    setSending(false);
    setFailure(result);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <Stack>
        {/* What happens, and whether there is a way back. */}
        {isFinal ? (
          <Alert
            color="warning"
            icon={<IconAlertTriangle aria-hidden />}
            title="This cannot be undone"
          >
            openBIS has no trash for a {kindLabel}. It deletes only an empty
            one; what is in the trash counts as well.
          </Alert>
        ) : (
          <Text size="sm">
            This {kindLabel} goes to the trash of openBIS, where it can be
            restored
            {contents.length > 0 && ". This goes with it"}
            {contents.length > 0 ? ":" : "."}
          </Text>
        )}
        {!isFinal && contents.length > 0 && (
          <List size="sm">
            {contents.map((content) => (
              <List.Item key={content}>{content}</List.Item>
            ))}
          </List>
        )}
        {/* openBIS keeps the reason with the deletion. */}
        <TextInput
          label="Reason"
          withAsterisk
          aria-required
          value={reason}
          onChange={(event) => setReason(event.currentTarget.value)}
          disabled={sending}
          autoComplete="off"
          data-autofocus
        />
        {/* Typing the code takes longer than a click by mistake. */}
        {isFinal && (
          <TextInput
            label={`Type the code ${entity.code} to confirm`}
            styles={{ label: { overflowWrap: "anywhere" } }}
            value={code}
            onChange={(event) => setCode(event.currentTarget.value)}
            disabled={sending}
            autoComplete="off"
            spellCheck={false}
          />
        )}
        <ActionError failure={failure} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            type="submit"
            color="danger"
            loading={sending}
            disabled={!isReady}
          >
            {isFinal ? "Delete for good" : "Move to trash"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/**
 * Asks for the reason before an entity is deleted.
 *
 * - Collections, objects, and datasets go to the trash. The dialog lists what
 *   goes with them; there is an undo afterwards.
 * - Projects and spaces are gone for good, so the user types the code.
 */
export function DeleteDialog({ opened, onClose, ...form }: DeleteDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Delete ${ENTITY_KIND_LABELS[form.entity.kind].toLowerCase()}`}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <DeleteForm {...form} onClose={onClose} />
    </Modal>
  );
}
