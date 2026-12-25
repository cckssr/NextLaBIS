"use client";

import { Stack } from "@mantine/core";
import {
  useCallback,
  useEffect,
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
} from "../../../lib/entities/entityPatch";
import { EntityEditBar } from "./EntityEditBar.client";
import {
  EntityEditContext,
  type EntityEditBackup,
  type EntityEditContextValue,
  type EntityEditPart,
} from "./entityEditContext";

export const ENTITY_EDIT_ERRORS = {
  saveFailed: "Saving failed. Your changes are still here; try again.",
} as const;

export interface EntityEditProviderProps {
  /** Receives the changes of all parts at once. Not called without changes. */
  onSave: SaveEntity;
  /**
   * Mode at the start and after discarding; `edit` for a new entity.
   * @default "view"
   */
  initialMode?: "view" | "edit";
  /** A frozen entity cannot be edited: openBIS rejects every change. */
  frozen?: boolean;
  /** Contains the parts and an `EntityEditButton`. */
  children: ReactNode;
}

/** Only as good as the backup of the part that has the worst one. */
function combineBackup(parts: readonly EntityEditPart[]): EntityEditBackup {
  const changed = parts.filter((part) =>
    part.fields.some((field) => field.changed),
  );
  if (changed.some((part) => part.backup === "failed")) return "failed";
  return changed.length > 0 && changed.every((part) => part.backup === "kept")
    ? "kept"
    : "none";
}

/**
 * The one edit mode of an entity page. Everything editable inside registers
 * as a part (`useEntityEditPart`), and the bar at the bottom saves or
 * discards all parts together.
 *
 * - The bar counts changes and errors as they arise and leads to the fields.
 * - Save, also with Ctrl/Cmd+S, asks every part to validate. If one has an error, nothing is sent
 *   and its first field with an error gets the focus.
 * - Otherwise the changes of all parts go to `onSave` in one patch, so an
 *   entity is never saved in part.
 * - State belongs to the provider, not to the app: several entities can be
 *   open next to each other. Give it a `key` that changes with the entity.
 */
export function EntityEditProvider({
  onSave,
  initialMode = "view",
  frozen = false,
  children,
}: EntityEditProviderProps) {
  const [requestedMode, setMode] = useState(initialMode);
  const mode = frozen ? "view" : requestedMode;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedSaves, setFailedSaves] = useState(0);
  const [partsById, setPartsById] = useState<Record<string, EntityEditPart>>(
    {},
  );
  const editButtonRef = useRef<HTMLButtonElement>(null);
  // In the order they were mounted, which is their order on the page.
  const parts = Object.values(partsById);
  const locked = parts.some((part) => part.locked);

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
  const startEditing = useCallback(() => setMode("edit"), []);

  const context = useMemo<EntityEditContextValue>(
    () => ({
      mode,
      frozen,
      saving,
      locked,
      startEditing,
      editButtonRef,
      reportPart,
      removePart,
    }),
    [mode, frozen, saving, locked, startEditing, reportPart, removePart],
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

  // After the parts have rendered their errors.
  const focusedFailure = useRef(0);
  useEffect(() => {
    if (focusedFailure.current === failedSaves) return;
    focusedFailure.current = failedSaves;
    parts.some((part) => part.actions.current.focusFirstError());
  }, [failedSaves, parts]);

  async function handleSave() {
    if (saving || locked) return;
    setError(null);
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
    if (Object.keys(patch).length > 0) {
      setSaving(true);
      try {
        result = await onSave(patch);
      } catch {
        result = { ok: false };
      }
      setSaving(false);
    }

    const messages = parts.flatMap((part) =>
      part.actions.current.applyResult(result),
    );
    if (result.ok) {
      setMode("view");
      return;
    }
    if (result.formError) messages.unshift(result.formError);
    const explained =
      messages.length > 0 ||
      Object.keys(result.propertyErrors ?? {}).length > 0;
    if (!explained) messages.push(ENTITY_EDIT_ERRORS.saveFailed);
    setError(messages.length > 0 ? messages.join("\n") : null);
    setFailedSaves((n) => n + 1);
  }

  function handleShowField(key: string) {
    parts
      .find((part) => part.fields.some((field) => field.key === key))
      ?.actions.current.focusField(key);
  }

  function handleDiscard() {
    for (const part of parts) part.actions.current.discard();
    setError(null);
    setMode(initialMode);
  }

  return (
    <EntityEditContext value={context}>
      <Stack gap="lg">
        {children}
        {mode === "edit" && (
          <EntityEditBar
            fields={parts.flatMap((part) => part.fields)}
            backup={combineBackup(parts)}
            error={error}
            saving={saving}
            locked={locked}
            isNew={initialMode === "edit"}
            onShowField={handleShowField}
            onDiscard={handleDiscard}
            onSave={handleSave}
          />
        )}
      </Stack>
    </EntityEditContext>
  );
}
