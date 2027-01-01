"use client";

import { Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  mergeEntityPatches,
  type EntityPatch,
  type EntitySaveResult,
  type SaveEntity,
} from "@/lib/entities/entityPatch";
import { formatCount } from "@/lib/utils/pluralize";
import { EntityEditBar } from "./EntityEditBar.client";
import {
  EntityEditContext,
  type EntityEditBackup,
  type EntityEditContextValue,
  type EntityEditPart,
} from "./entityEditContext";
import { EntityLeaveGuard } from "./EntityLeaveGuard.client";
import { useEntityTab } from "./entityTabsContext";

export const ENTITY_EDIT_ERRORS = {
  saveFailed: "Saving failed. Your changes are still here; try again.",
} as const;

/** Time to undo discarding; longer than a message that is only read. */
const UNDO_TIME_MS = 10_000;

export interface EntityEditProviderProps {
  /**
   * Receives the changes of all parts at once. Without changes it is only
   * called for a new entity (`initialMode="edit"`).
   */
  onSave: SaveEntity;
  /**
   * Leaves the page after saving, e.g. for the page of a new entity. The form
   * then stays locked until it is gone, and the caller confirms the save.
   */
  onSaved?: () => void;
  /**
   * What the button that saves says.
   * @default "Save"
   */
  saveLabel?: string;
  /** Choices about saving, next to the buttons of the bar. */
  saveOptions?: ReactNode;
  /**
   * Mode at the start and after discarding; `edit` for a new entity.
   * @default "view"
   */
  initialMode?: "view" | "edit";
  /** A frozen entity cannot be edited: openBIS rejects every change. */
  frozen?: boolean;
  /** The page is loaded again; *Edit* waits, so that no input gets lost. */
  reloading?: boolean;
  /**
   * This provider takes the place of the one that saved: the focus goes to
   * *Edit*, unless the user has moved it elsewhere. Read once.
   */
  returnFocus?: boolean;
  /** Contains the parts and an `EntityEditButton`. */
  children: ReactNode;
}

/** Only as good as the backup of the part that has the worst one. */
function combineBackup(parts: readonly EntityEditPart[]): EntityEditBackup {
  const changed = parts.filter((part) =>
    part.fields.some((field) => field.changed),
  );
  if (changed.some((part) => part.backup === "failed")) return "failed";
  if (changed.length === 0 || changed.some((part) => part.backup === "none")) {
    return "none";
  }
  return changed.every((part) => part.backup === "kept") ? "kept" : "pending";
}

/**
 * The one edit mode of an entity page. Everything editable inside registers
 * as a part (`useEntityEditPart`), and the bar at the bottom saves or
 * discards all parts together.
 *
 * - The bar counts changes and errors as they arise and leads to the fields.
 * - Save, also with Ctrl/Cmd+S, asks every part to validate. If one has an
 *   error, nothing is sent and its first field with an error gets the focus.
 * - Otherwise the changes of all parts go to `onSave` in one patch, so an
 *   entity is never saved in part.
 * - A short notification confirms saving. Errors stay in the bar and at the
 *   fields until they are solved.
 * - Discarding asks nothing, but can be undone for ten seconds; for longer with
 *   the keyboard, which takes more steps to the button.
 * - Leaving the page with unsaved changes asks first, except inside the app
 *   if the page has a tab: they are there again when the user comes back.
 * - State belongs to the provider, not to the app: several entities can be
 *   open next to each other. Give it a `key` that changes with the entity.
 */
export function EntityEditProvider({
  onSave,
  onSaved,
  saveLabel,
  saveOptions,
  initialMode = "view",
  frozen = false,
  reloading = false,
  returnFocus = false,
  children,
}: EntityEditProviderProps) {
  const [requestedMode, setMode] = useState(initialMode);
  const mode = frozen ? "view" : requestedMode;
  const isNew = initialMode === "edit";
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const saving = sending || leaving;
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string>();
  const [failedSaves, setFailedSaves] = useState(0);
  const [partsById, setPartsById] = useState<Record<string, EntityEditPart>>(
    {},
  );
  const editButtonRef = useRef<HTMLButtonElement>(null);
  // In the order they were mounted, which is their order on the page.
  const parts = Object.values(partsById);
  const locked = parts.some((part) => part.locked);
  const parents = parts.find((part) => part.parents)?.parents ?? null;
  const backup = combineBackup(parts);
  const changeCount = parts
    .flatMap((part) => part.fields)
    .filter((field) => field.changed).length;

  // The tab marks unsaved changes, and brings them back.
  const tab = useEntityTab();
  const resume = tab?.hasDraft ?? false;
  const reportDraft = tab?.reportDraft;
  const isKept = backup === "kept" || backup === "pending";
  const hasDraft = changeCount > 0 && isKept;
  // Before that, changes of an earlier visit may still turn up.
  const isSettled =
    parts.length > 0 && !locked && !parts.some((part) => part.loading);
  useEffect(() => {
    if (isSettled) reportDraft?.(hasDraft);
  }, [isSettled, hasDraft, reportDraft]);

  const reportPart = useCallback(
    (id: string, part: EntityEditPart) =>
      setPartsById((current) => ({ ...current, [id]: part })),
    [],
  );
  const removePart = useCallback(
    (id: string) =>
      setPartsById((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      }),
    [],
  );
  const notificationId = useId();
  const savedId = `${notificationId}-saved`;
  const undoId = `${notificationId}-undo`;
  // They would cover the bar.
  const hideNotifications = useCallback(() => {
    notifications.hide(savedId);
    notifications.hide(undoId);
  }, [savedId, undoId]);
  const startEditing = useCallback(() => {
    hideNotifications();
    setMode("edit");
  }, [hideNotifications]);

  const context = useMemo<EntityEditContextValue>(
    () => ({
      mode,
      frozen,
      saving,
      locked,
      reloading,
      resume,
      startEditing,
      parents,
      editButtonRef,
      reportPart,
      removePart,
    }),
    [
      mode,
      frozen,
      saving,
      locked,
      reloading,
      resume,
      startEditing,
      parents,
      reportPart,
      removePart,
    ],
  );

  // The button that switched the mode is gone afterwards; keep the focus
  // here, so keyboard users do not start over at the top of the page.
  const previousMode = useRef(mode);
  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    if (mode === "edit") parts[0]?.actions.current.focus();
    else editButtonRef.current?.focus({ preventScroll: true });
  }, [mode, parts]);

  const takesFocus = useRef(returnFocus);
  useEffect(() => {
    if (!takesFocus.current) return;
    takesFocus.current = false;
    if (document.activeElement !== document.body) return;
    editButtonRef.current?.focus({ preventScroll: true });
  }, []);

  // After the parts have rendered their errors.
  const focusedFailure = useRef(0);
  useEffect(() => {
    if (focusedFailure.current === failedSaves) return;
    focusedFailure.current = failedSaves;
    parts.some((part) => part.actions.current.focusFirstError());
  }, [failedSaves, parts]);

  // Undoing would overwrite new changes, and needs the page.
  const hasChanges = changeCount > 0;
  useEffect(() => {
    if (hasChanges) notifications.hide(undoId);
  }, [hasChanges, undoId]);
  useEffect(() => () => void notifications.hide(undoId), [undoId]);

  // Only now have the parts taken over the saved values and dropped their
  // drafts; leaving earlier would keep a draft of what is saved.
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  });
  useEffect(() => {
    if (leaving) onSavedRef.current?.();
  }, [leaving]);

  async function handleSave() {
    if (saving || locked) return;
    setError(null);
    setErrorCode(undefined);
    // All of them, so that every part shows its errors.
    const prepared = parts.map((part) => part.actions.current.prepare());
    const patches = prepared.filter(
      (patch): patch is EntityPatch => patch !== null,
    );
    if (patches.length < prepared.length) {
      setFailedSaves((n) => n + 1);
      return;
    }
    const patch = mergeEntityPatches(patches);

    let result: EntitySaveResult = { ok: true };
    if (Object.keys(patch).length > 0 || isNew) {
      setSending(true);
      try {
        result = await onSave(patch);
      } catch {
        result = { ok: false };
      }
      setSending(false);
    }

    const messages = parts.flatMap((part) =>
      part.actions.current.applyResult(result),
    );
    if (result.ok && onSaved) {
      setLeaving(true);
      return;
    }
    if (result.ok) {
      setMode("view");
      if (changeCount > 0) {
        notifications.show({
          id: savedId,
          icon: <IconCheck size={18} aria-hidden />,
          color: "success",
          message: `${formatCount(changeCount, "change")} saved`,
        });
      }
      return;
    }
    if (result.formError) messages.unshift(result.formError);
    const explained =
      messages.length > 0 ||
      result.codeError !== undefined ||
      Object.keys(result.propertyErrors ?? {}).length > 0;
    if (!explained) messages.push(ENTITY_EDIT_ERRORS.saveFailed);
    setError(messages.length > 0 ? messages.join("\n") : null);
    setErrorCode(result.errorCode);
    setFailedSaves((n) => n + 1);
  }

  function handleShowField(key: string) {
    parts
      .find((part) => part.fields.some((field) => field.key === key))
      ?.actions.current.focusField(key);
  }

  function handleDiscard() {
    const byKeyboard = document.activeElement?.matches(":focus-visible");
    const undoParts = parts.map((part) => part.actions.current.discard());
    setError(null);
    setMode(initialMode);
    if (changeCount === 0) return;

    function handleUndo() {
      notifications.hide(undoId);
      for (const undo of undoParts) undo();
      setError(error);
      setMode("edit");
    }
    notifications.show({
      id: undoId,
      color: "warning",
      autoClose: byKeyboard ? false : UNDO_TIME_MS,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">{formatCount(changeCount, "change")} discarded</Text>
          <Button size="compact-sm" variant="default" onClick={handleUndo}>
            Undo
          </Button>
        </Group>
      ),
    });
  }

  return (
    <EntityEditContext value={context}>
      <Stack gap="lg">
        {/* The page. Everything editable in it registers itself. */}
        {children}
        {/* Bar at the bottom of the window: changes, errors, Discard, and Save. */}
        {mode === "edit" && (
          <EntityEditBar
            fields={parts.flatMap((part) => part.fields)}
            backup={backup}
            error={error}
            errorCode={errorCode}
            saving={saving}
            locked={locked}
            isNew={isNew}
            saveLabel={saveLabel}
            options={saveOptions}
            onShowField={handleShowField}
            onDiscard={handleDiscard}
            onSave={handleSave}
          />
        )}
        {/* Question before leaving the page with unsaved changes. */}
        <EntityLeaveGuard
          changeCount={changeCount}
          backup={backup}
          comesBack={tab !== null && isKept}
        />
      </Stack>
    </EntityEditContext>
  );
}
