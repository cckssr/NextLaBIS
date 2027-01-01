"use client";

import {
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  Radio,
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
  ONLY_FILES,
  type FreezeFlag,
  type FreezeScope,
} from "@/lib/entities/freezeState";
import type {
  OpenbisEntity,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import { ActionError, type ActionErrorProps } from "./ActionError.client";

/** What stays as it is, because openBIS freezes only the entity itself. */
const NOT_INCLUDED: Record<OpenbisEntityKind, string> = {
  SPACE: "Projects and objects in it are not frozen and can still be edited.",
  PROJECT:
    "Collections and objects in it are not frozen and can still be edited.",
  COLLECTION:
    "Objects and datasets in it are not frozen and can still be edited.",
  OBJECT: "Its children and datasets are not frozen and can still be edited.",
  DATASET:
    "Its children and components are not frozen and can still be edited.",
};

/** What stays as it is if only the files are frozen. */
const FILES_NOT_INCLUDED: Partial<Record<OpenbisEntityKind, string>> = {
  COLLECTION:
    "Its properties can still be edited, and files can still be added to its objects and datasets.",
  OBJECT:
    "Its properties can still be edited, and datasets can still be added.",
};

export interface FreezeDialogProps {
  entity: OpenbisEntity;
  opened: boolean;
  onClose: () => void;
  /** Offer the entity itself. @default true */
  canFreeze?: boolean;
  /** Offer only its files. @default false */
  canFreezeFiles?: boolean;
  /** Freezes the entity with these flags, or only its files. */
  onFreeze: (scope: FreezeScope) => Promise<EntityActionResult>;
}

/** Mounted with the dialog, so that it starts anew each time. */
function FreezeForm({
  entity,
  canFreeze = true,
  canFreezeFiles = false,
  onClose,
  onFreeze,
}: Omit<FreezeDialogProps, "opened">) {
  const openFlags = getOpenFlags(entity);
  // As the ELN does it: new objects and datasets can still be derived.
  const [flags, setFlags] = useState<FreezeFlag[]>(
    entity.frozen ? [] : openFlags.filter((f) => f !== "frozenForChildren"),
  );
  const [onlyFiles, setOnlyFiles] = useState(!canFreeze && canFreezeFiles);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<ActionErrorProps["failure"]>(null);

  const kindLabel = ENTITY_KIND_LABELS[entity.kind].toLowerCase();
  const isConfirmed = code.trim().toUpperCase() === entity.code.toUpperCase();
  const hasEffect = onlyFiles || !entity.frozen || flags.length > 0;
  const hasFiles = "frozenForFiles" in entity;

  async function handleSubmit() {
    if (!isConfirmed || !hasEffect || sending) return;
    setSending(true);
    setFailure(null);
    const result = await onFreeze(
      onlyFiles ? ONLY_FILES : openFlags.filter((flag) => flags.includes(flag)),
    );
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
        {/* What cannot be undone. */}
        <Alert
          color="warning"
          icon={<IconAlertTriangle aria-hidden />}
          title="This cannot be undone"
        >
          openBIS has no way to unfreeze, not even for administrators.
        </Alert>
        {/* Everything, or only the files; not everyone has the choice. */}
        {canFreeze && canFreezeFiles && (
          <Radio.Group
            label="What to freeze"
            value={onlyFiles ? "files" : "all"}
            onChange={(value) => setOnlyFiles(value === "files")}
          >
            <Stack gap="xs" mt="xs">
              <Radio
                value="all"
                label={`The ${kindLabel} and its files`}
                disabled={sending}
              />
              <Radio value="files" label="Only its files" disabled={sending} />
            </Stack>
          </Radio.Group>
        )}
        {/* What is frozen, and what is not. */}
        <Text size="sm">
          {onlyFiles
            ? `Nobody can add, change, or delete files of this ${kindLabel} any more. ${FILES_NOT_INCLUDED[entity.kind] ?? ""}`
            : `${
                entity.frozen
                  ? `This ${kindLabel} is frozen already. You can lock more.`
                  : hasFiles
                    ? `Nobody can edit or delete this ${kindLabel} or change its files any more.`
                    : `Nobody can edit or delete this ${kindLabel} any more.`
              } ${NOT_INCLUDED[entity.kind]}`}
        </Text>
        {/* What else is locked. */}
        {!onlyFiles && (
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
        )}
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
        <ActionError failure={failure} />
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
 * - On openBIS 7, the files of an object or collection can be frozen alone. That
 *   needs only the right to change it, so some users have no choice here.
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
      title={
        form.canFreeze === false && form.canFreezeFiles
          ? "Freeze files"
          : `Freeze ${ENTITY_KIND_LABELS[form.entity.kind].toLowerCase()}`
      }
      centered
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <FreezeForm {...form} onClose={onClose} />
    </Modal>
  );
}
