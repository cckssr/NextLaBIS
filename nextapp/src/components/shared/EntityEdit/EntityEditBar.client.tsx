"use client";

import {
  Alert,
  Anchor,
  Button,
  Collapse,
  Group,
  Stack,
  Text,
  Tooltip,
  VisuallyHidden,
  Kbd,
} from "@mantine/core";
import { useHotkeys, useOs } from "@mantine/hooks";
import {
  IconAlertCircle,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import { useId, useRef, useState, type ReactNode } from "react";

import classes from "./EntityEditBar.module.css";
import type { EntityEditBackup, EntityEditField } from "./entityEditContext";
import { ErrorCode } from "@/components/shared/ErrorCode/ErrorCode.client";
import { formatCount } from "@/lib/utils/pluralize";

export interface EntityEditBarProps {
  /** Fields that are changed or need attention, in the order of the page. */
  fields: readonly EntityEditField[];
  /** Whether the changes would survive a crash. */
  backup: EntityEditBackup;
  /** Why saving failed, unless it is shown at a field. */
  error: string | null;
  /** Leads to the entry of `error` in the log of the server. */
  errorCode?: string;
  saving: boolean;
  /** The user has to decide something on the page first. */
  locked: boolean;
  /**
   * A new entity has no view mode to go back to, and can be saved without
   * changes.
   */
  isNew: boolean;
  /**
   * What the button that saves says.
   * @default "Save"
   */
  saveLabel?: string;
  /** Choices about saving, next to the buttons. */
  options?: ReactNode;
  onDiscard: () => void;
  onSave: () => void;
  /** Leads to a field, by its `key`. */
  onShowField: (key: string) => void;
}

const BACKUP_HINT: Record<EntityEditBackup, string> = {
  none: "",
  pending: "",
  kept: ", kept in this browser",
  failed: ", no local backup available",
};

/**
 * State of the unsaved changes, with the buttons to save or discard them.
 *
 * - Fields that need attention are counted as soon as they show their error;
 *   each click leads to the next one.
 * - The number of changes opens a list of the changed fields, to check what
 *   will be saved.
 * - Ctrl/Cmd+S saves, also from within a field.
 */
export function EntityEditBar({
  fields,
  backup,
  error,
  errorCode,
  saving,
  locked,
  isNew,
  saveLabel = "Save",
  options,
  onDiscard,
  onSave,
  onShowField,
}: EntityEditBarProps) {
  const listId = useId();
  const [listOpened, setListOpened] = useState(false);
  const lastShown = useRef<string | null>(null);
  const os = useOs();

  const errors = fields.filter((field) => field.hasError);
  const changeCount = fields.filter((field) => field.changed).length;
  const canSave = !locked && !saving && (changeCount > 0 || isNew);

  useHotkeys(
    [
      [
        "mod+S",
        () => {
          if (canSave) onSave();
        },
      ],
    ],
    // Also while typing; the browser would save the page otherwise.
    [],
  );

  function showNextError() {
    const last = errors.findIndex((field) => field.key === lastShown.current);
    const { key } = errors[(last + 1) % errors.length];
    lastShown.current = key;
    onShowField(key);
  }

  return (
    <Stack gap="sm" className={classes.bar} data-entity-edit-bar>
      {/* Errors of saving that belong to no field. */}
      {error && (
        <Alert
          role="alert"
          color="danger"
          icon={<IconAlertCircle aria-hidden />}
          title="Not saved"
          style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}
        >
          {error}
          <ErrorCode code={errorCode} />
        </Alert>
      )}
      {/* List of the changed fields; opened by the number of changes below. */}
      <Collapse
        id={listId}
        expanded={listOpened && fields.length > 0}
        keepMountedMode="display-none"
      >
        <Group
          component="ul"
          gap="xs"
          className={classes.list}
          aria-label="Changed fields"
        >
          {fields.map(({ key, label, hasError }) => (
            <li key={key}>
              <Anchor
                component="button"
                type="button"
                size="sm"
                c={hasError ? "danger" : undefined}
                onClick={() => onShowField(key)}
              >
                {label}
                {hasError && (
                  <VisuallyHidden> (needs attention)</VisuallyHidden>
                )}
              </Anchor>
            </li>
          ))}
        </Group>
      </Collapse>

      <Group justify="space-between" gap="sm">
        {/* Left: what is open before saving. */}
        <Group gap="4px var(--mantine-spacing-md)" role="status">
          {/* If there are errors, the fields are indicated. */}
          {errors.length > 0 && (
            <Tooltip
              label="Click to go to the next field that needs attention"
              withArrow
            >
              <Anchor
                component="button"
                type="button"
                size="sm"
                ta="start"
                c="danger"
                onClick={showNextError}
              >
                {formatCount(errors.length, "field needs", "fields need")}{" "}
                attention
              </Anchor>
            </Tooltip>
          )}
          {/* On change, list and links of fields are shown. */}
          {changeCount > 0 && (
            <Tooltip
              label={`${backup === "kept" ? "Changed fields are kept in this browser, even if the page is closed or reloaded. " : ""}Toggle the list of changed fields to see which ones.`}
              multiline
              maw={310}
              withArrow
            >
              <Anchor
                component="button"
                type="button"
                size="sm"
                ta="start"
                c="dimmed"
                aria-expanded={listOpened}
                aria-controls={listId}
                onClick={() => setListOpened((opened) => !opened)}
              >
                {`${formatCount(changeCount, "unsaved change")}${BACKUP_HINT[backup]}`}
                {listOpened ? (
                  <IconChevronDown size={14} className={classes.chevron} />
                ) : (
                  <IconChevronUp size={14} className={classes.chevron} />
                )}
              </Anchor>
            </Tooltip>
          )}
          {fields.length === 0 && (
            <Text size="sm" c="dimmed">
              No changes
            </Text>
          )}
        </Group>
        {/* Right: choices about saving; discard or save the changes. */}
        <Group gap="sm">
          {options}
          {(changeCount > 0 || !isNew) && (
            <Tooltip
              label="Discard all changes"
              disabled={changeCount === 0}
              withArrow
            >
              <Button
                variant="default"
                onClick={onDiscard}
                disabled={saving || locked}
              >
                {changeCount > 0 ? "Discard" : "Cancel"}
              </Button>
            </Tooltip>
          )}
          <Tooltip
            label={
              os === "macos" || os === "ios" ? (
                <div>
                  <Kbd>⌘</Kbd> + <Kbd>S</Kbd>
                </div>
              ) : (
                <div>
                  <Kbd>Ctrl</Kbd> + <Kbd>S</Kbd>
                </div>
              )
            }
            disabled={!canSave}
            openDelay={200}
            withArrow
            pb={10}
          >
            <Button
              onClick={onSave}
              loading={saving}
              disabled={!canSave && !saving}
              aria-keyshortcuts="Control+S Meta+S"
            >
              {saveLabel}
            </Button>
          </Tooltip>
        </Group>
      </Group>
    </Stack>
  );
}
