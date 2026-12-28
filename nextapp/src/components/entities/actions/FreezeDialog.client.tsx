"use client";

import {
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useState } from "react";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import {
  getOpenFlags,
  lockedBy,
  type FreezeFlag,
} from "@/lib/entities/freezeState";
import type {
  OpenbisEntity,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";

/** What stays as it is, because openBIS freezes only the entity itself. */
const NOT_INCLUDED: Record<OpenbisEntityKind, string | null> = {
  SPACE: "Projects and objects in it are not frozen and can still be edited.",
  PROJECT:
    "Collections and objects in it are not frozen and can still be edited.",
  COLLECTION:
    "Objects and datasets in it are not frozen and can still be edited.",
  OBJECT: "Its children and datasets are not frozen and can still be edited.",
  DATASET:
    "Its children and components are not frozen and can still be edited.",
};

export interface FreezeDialogProps {
  entity: OpenbisEntity;
  opened: boolean;
  onClose: () => void;
  /** Freezes the entity, and locks what the flags say. */
  onFreeze: (flags: FreezeFlag[]) => Promise<EntityActionResult>;
}

/** Mounted with the dialog, so that it starts anew each time. */
function FreezeForm({
  entity,
  onClose,
  onFreeze,
}: Omit<FreezeDialogProps, "opened">) {
  const openFlags = getOpenFlags(entity);
  // As the ELN does it: new objects and datasets can still be derived.
  const [flags, setFlags] = useState<FreezeFlag[]>(
    entity.frozen ? [] : openFlags.filter((f) => f !== "frozenForChildren"),
  );
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kindLabel = ENTITY_KIND_LABELS[entity.kind].toLowerCase();
  const isConfirmed = code.trim().toUpperCase() === entity.code.toUpperCase();
  const hasEffect = !entity.frozen || flags.length > 0;

  async function handleSubmit() {
    if (!isConfirmed || !hasEffect || sending) return;
    setSending(true);
    setError(null);
    const result = await onFreeze(
      openFlags.filter((flag) => flags.includes(flag)),
    );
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
        {/* What cannot be undone. */}
        <Alert
          color="warning"
          icon={<IconAlertTriangle aria-hidden />}
          title="This cannot be undone"
        >
          openBIS has no way to unfreeze, not even for administrators.
        </Alert>
        {/* What is frozen, and what is not. */}
        <Text size="sm">
          {entity.frozen
            ? `This ${kindLabel} is frozen already. You can lock more.`
            : `Nobody can edit or delete this ${kindLabel} any more.`}{" "}
          {NOT_INCLUDED[entity.kind]}
        </Text>
        {/* What else is locked. */}
        <Checkbox.Group
          label="Also lock adding and removing"
          value={flags}
          onChange={(value) => setFlags(value as FreezeFlag[])}
        >
          <Stack gap="xs" mt="xs">
            {openFlags.map((flag) => (
              <Checkbox
                key={flag}
                value={flag}
                label={lockedBy(flag).replace(/^./, (c) => c.toUpperCase())}
                disabled={sending}
              />
            ))}
          </Stack>
        </Checkbox.Group>
        {/* Typing the code takes longer than a click by mistake. */}
        <TextInput
          label={`Type the code ${entity.code} to confirm`}
          styles={{ label: { overflowWrap: "anywhere" } }}
          value={code}
          onChange={(event) => setCode(event.currentTarget.value)}
          disabled={sending}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
        />
        {error && (
          <Text size="sm" c="danger" role="alert">
            {error}
          </Text>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            type="submit"
            color="danger"
            loading={sending}
            disabled={!isConfirmed || !hasEffect}
          >
            Freeze
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/**
 * Asks before an entity is frozen for good.
 *
 * - The flags lock what can be added or removed. All are selected except the
 *   one for children, as in the openBIS ELN.
 * - It says that the content is not frozen with it.
 * - The user types the code, because there is no undo.
 * - A frozen entity can get more flags later; then only those are offered.
 */
export function FreezeDialog({ opened, onClose, ...form }: FreezeDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Freeze ${ENTITY_KIND_LABELS[form.entity.kind].toLowerCase()}`}
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <FreezeForm {...form} onClose={onClose} />
    </Modal>
  );
}
