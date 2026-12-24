"use client";

import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";

import classes from "./EntityEditBar.module.css";
import type { EntityEditBackup } from "./entityEditContext";

export interface EntityEditBarProps {
  changeCount: number;
  /** Fields that need attention before the entity can be saved. */
  errorCount: number;
  /** Whether the changes would survive a crash. */
  backup: EntityEditBackup;
  /** Why saving failed, unless it is shown at a field. */
  error: string | null;
  saving: boolean;
  /** The user has to decide something on the page first. */
  locked: boolean;
  /** Without changes, offer to leave edit mode. A new entity cannot. */
  canCancel: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

const BACKUP_HINT: Record<EntityEditBackup, string> = {
  none: "",
  kept: ", kept in this browser",
  failed: ", no local backup available",
};

function count(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** State of the unsaved changes, with the buttons to save or discard them. */
export function EntityEditBar({
  changeCount,
  errorCount,
  backup,
  error,
  saving,
  locked,
  canCancel,
  onDiscard,
  onSave,
}: EntityEditBarProps) {
  return (
    <Stack gap="sm" className={classes.bar}>
      {error && (
        <Alert
          role="alert"
          color="danger"
          icon={<IconAlertCircle aria-hidden />}
          title="Not saved"
          style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}
        >
          {error}
        </Alert>
      )}
      <Group justify="space-between" gap="sm">
        <Text
          size="sm"
          role="status"
          c={errorCount > 0 ? "var(--mantine-color-error)" : "dimmed"}
        >
          {errorCount > 0
            ? `${count(errorCount, "field needs", "fields need")} attention`
            : changeCount > 0
              ? `${count(changeCount, "unsaved change", "unsaved changes")}${BACKUP_HINT[backup]}`
              : "No changes"}
        </Text>
        <Group gap="sm">
          {(changeCount > 0 || canCancel) && (
            <Button
              variant="default"
              onClick={onDiscard}
              disabled={saving || locked}
            >
              {changeCount > 0 ? "Discard" : "Cancel"}
            </Button>
          )}
          <Button onClick={onSave} loading={saving} disabled={locked}>
            Save
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}
