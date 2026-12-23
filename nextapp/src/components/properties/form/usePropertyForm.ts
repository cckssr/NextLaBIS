import { useForm } from "@mantine/form";
import { useCallback, useMemo, useState } from "react";

import { getPropertyCodec } from "../../../lib/properties/codecRegistry";
import { rawToFieldState } from "../../../lib/properties/fieldState";
import {
  findMissingMandatory,
  propertyFieldKey,
  toFormState,
  toPropertyPatch,
  type InvalidStoredValue,
} from "../../../lib/properties/formValues";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "../../../lib/properties/model";
import { getPropertyLock } from "../../../lib/properties/propertyAccess";
import {
  planDraftRestore,
  toDraftEntries,
  type PropertyDraftPlan,
  type UnrestorableChange,
} from "../../../lib/properties/propertyDraft";
import type {
  PropertySaveResult,
  SaveProperties,
} from "../../../lib/properties/propertySave";
import { usePropertyDraft } from "./usePropertyDraft";

export const PROPERTY_FORM_ERRORS = {
  required: "Required",
  saveFailed: "Saving failed. Your changes are still here; try again.",
} as const;

export interface UsePropertyFormOptions {
  /** Assignments of the entity type; keep the reference stable. */
  assignments: readonly PropertyAssignment[];
  /** Raw values as loaded. Read once: remount the form for another entity. */
  properties: RawPropertyValues;
  onSave: SaveProperties;
  /** Keeps unsaved changes in the browser under this key (`toDraftKey`). */
  draftKey?: string;
  /** Nothing can be restored into a frozen entity. */
  frozen?: boolean;
}

/** A copy of `record` without `key`; the same object if it has no such key. */
function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const next = { ...record };
  delete next[key];
  return next;
}

/**
 * Central state of an entity's property form (decisions 32 and 34 in
 * "Properties/Introduction"). `@mantine/form` holds values and errors; the
 * rules (parsing, patch, mandatory, locks) are pure functions in
 * `lib/properties`, so the library stays replaceable.
 *
 * Fields keep text that does not parse to themselves and only report the
 * error, so discarding cannot reach that text through `value`. Render fields
 * with `getRevision` in their `key`: it changes on discard and after a save.
 */
export function usePropertyForm({
  assignments,
  properties,
  onSave,
  draftKey,
  frozen,
}: UsePropertyFormOptions) {
  // What is stored on the server, as far as this form knows.
  const [stored, setStored] = useState(() =>
    toFormState(assignments, properties),
  );
  const [storedRaw, setStoredRaw] = useState(properties);
  // "controlled": the fields need `value`, not `defaultValue`.
  const form = useForm<Record<string, unknown>>({
    mode: "controlled",
    initialValues: stored.values,
  });
  const [invalid, setInvalid] = useState<Record<string, InvalidStoredValue>>(
    stored.invalid,
  );
  // Errors of input that does not parse, reported by the fields.
  const [inputErrors, setInputErrors] = useState<Record<string, string>>({});
  // The text behind `inputErrors`, only for the local draft.
  const [inputTexts, setInputTexts] = useState<Record<string, string>>({});
  // Restored properties someone else changed since: the value the user
  // started from, by code.
  const [conflictBases, setConflictBases] = useState<RawPropertyValues>({});
  const [unrestorable, setUnrestorable] = useState<UnrestorableChange[]>([]);
  // A save was blocked: also show input errors of fields not left yet.
  const [saveBlocked, setSaveBlocked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const [fieldRevisions, setFieldRevisions] = useState<Record<string, number>>(
    {},
  );

  const { setFieldValue, clearFieldError } = form;

  /** Stable, so that memoized fields only render on their own change. */
  const setValue = useCallback(
    (key: string, value: unknown) => {
      setFieldValue(key, value);
      setInvalid((current) => without(current, key));
      // A restored input was never reported as invalid by the field itself.
      setInputErrors((current) => without(current, key));
    },
    [setFieldValue],
  );

  const setInputError = useCallback(
    (key: string, error: string | null) => {
      // The input changed, so an earlier "Required" or server error is moot.
      clearFieldError(key);
      setInputErrors((current) =>
        error === null ? without(current, key) : { ...current, [key]: error },
      );
    },
    [clearFieldError],
  );

  const patch = useMemo(
    () =>
      toPropertyPatch(assignments, stored, { values: form.values, invalid }),
    [assignments, stored, form.values, invalid],
  );

  const setInputText = useCallback((key: string, text: string) => {
    setInputTexts((current) => ({ ...current, [key]: text }));
  }, []);

  const changes = useMemo(
    () =>
      toDraftEntries(
        assignments,
        { ...storedRaw, ...conflictBases },
        patch,
        Object.fromEntries(
          Object.entries(inputErrors).map(([key, error]) => [
            key,
            { text: inputTexts[key] ?? "", error },
          ]),
        ),
      ),
    [assignments, storedRaw, conflictBases, patch, inputErrors, inputTexts],
  );

  const draft = usePropertyDraft({
    draftKey,
    changes,
    planRestore: (found) =>
      planDraftRestore(assignments, properties, found, { frozen }),
  });

  /** Puts a found draft into the form, on top of the stored values. */
  function restoreDraft({ restore, conflicts, dropped }: PropertyDraftPlan) {
    const values = { ...stored.values };
    const nextInvalid = { ...stored.invalid };
    const errors: Record<string, string> = {};
    const texts: Record<string, string> = {};
    for (const { propertyType } of assignments) {
      const entry = restore[propertyType.code];
      const codec = getPropertyCodec(propertyType);
      if (!entry || !codec) continue;
      const key = propertyFieldKey(propertyType.code);
      if (entry.input) {
        nextInvalid[key] = entry.input;
        errors[key] = entry.input.error;
        texts[key] = entry.input.text;
      } else {
        values[key] = rawToFieldState(codec, entry.value).value;
        delete nextInvalid[key];
      }
    }
    form.setValues(values);
    resetStatus();
    setInvalid(nextInvalid);
    setInputErrors(errors);
    setInputTexts(texts);
    setConflictBases(
      Object.fromEntries(conflicts.map((code) => [code, restore[code].base])),
    );
    setUnrestorable(dropped);
    draft.acceptFound();
  }

  /** Resolves a conflict with the value stored in openBIS. */
  function takeStoredValue(code: string) {
    const key = propertyFieldKey(code);
    form.setFieldValue(key, stored.values[key]);
    setInvalid((current) =>
      key in stored.invalid
        ? { ...current, [key]: stored.invalid[key] }
        : without(current, key),
    );
    setInputError(key, null);
    setConflictBases((current) => without(current, code));
    setFieldRevisions((current) => ({
      ...current,
      [key]: (current[key] ?? 0) + 1,
    }));
  }

  /** Error that keeps the form from being saved, or `null`. */
  function getError(key: string): string | null {
    const inputError = saveBlocked ? inputErrors[key] : undefined;
    const error = inputError ?? form.errors[key];
    return typeof error === "string" ? error : null;
  }

  function resetStatus() {
    form.clearErrors();
    setInputErrors({});
    setInputTexts({});
    setConflictBases({});
    setUnrestorable([]);
    setSaveBlocked(false);
    setFormError(null);
    setRevision((current) => current + 1);
  }

  function discard() {
    form.setValues(stored.values);
    setInvalid(stored.invalid);
    resetStatus();
  }

  function showServerErrors(result: PropertySaveResult & { ok: false }) {
    const fieldErrors: Record<string, string> = {};
    const messages = result.formError ? [result.formError] : [];
    for (const [code, message] of Object.entries(result.propertyErrors ?? {})) {
      const assignment = assignments.find((a) => a.propertyType.code === code);
      if (assignment && getPropertyLock(assignment) === null) {
        fieldErrors[propertyFieldKey(code)] = message;
      } else {
        // No input to show it at, e.g. a hidden property.
        messages.push(`${assignment?.propertyType.label ?? code}: ${message}`);
      }
    }
    if (messages.length === 0 && Object.keys(fieldErrors).length === 0) {
      messages.push(PROPERTY_FORM_ERRORS.saveFailed);
    }
    form.setErrors(fieldErrors);
    setFormError(messages.length > 0 ? messages.join("\n") : null);
  }

  /** Validates and saves the changes. Resolves to true when nothing is left. */
  async function save(): Promise<boolean> {
    if (saving) return false;
    const current = { values: form.values, invalid };
    const missing = findMissingMandatory(assignments, current)
      // Text that does not parse is reported as such, not as missing.
      .filter((key) => !(key in inputErrors));
    form.setErrors(
      Object.fromEntries(
        missing.map((key) => [key, PROPERTY_FORM_ERRORS.required]),
      ),
    );
    setFormError(null);
    if (missing.length > 0 || Object.keys(inputErrors).length > 0) {
      setSaveBlocked(true);
      return false;
    }

    if (Object.keys(patch).length > 0) {
      setSaving(true);
      let result: PropertySaveResult;
      try {
        result = await onSave(patch);
      } catch {
        result = { ok: false };
      }
      setSaving(false);
      if (!result.ok) {
        showServerErrors(result);
        return false;
      }
      setStored(current);
      setStoredRaw({ ...storedRaw, ...patch });
    }
    resetStatus();
    return true;
  }

  const blockingKeys = new Set(Object.keys(form.errors));
  if (saveBlocked) Object.keys(inputErrors).forEach((k) => blockingKeys.add(k));

  // Input that does not parse is a change too, although not in the patch.
  const changedCodes = new Set(Object.keys(patch).map(propertyFieldKey));
  Object.keys(inputErrors).forEach((key) => changedCodes.add(key));

  return {
    values: form.values,
    invalid,
    getError,
    /** Fields that need attention before the form can be saved. */
    errorCount: blockingKeys.size,
    /** Error of the whole entity, from the server. */
    formError,
    changeCount: changedCodes.size,
    saving,
    /** Changes when the field has to start over; goes into its `key`. */
    getRevision: (key: string) => `${revision}-${fieldRevisions[key] ?? 0}`,
    setValue,
    setInputError,
    setInputText,
    discard,
    save,
    /** A draft of an earlier visit, waiting for the user's decision. */
    foundDraft: draft.found,
    restoreDraft,
    discardFoundDraft: draft.discardFound,
    draftStatus: draft.status,
    /** Changes the restored draft had but the form cannot take. */
    unrestorable,
    /** Restored properties whose value in openBIS changed since the draft. */
    hasConflict: (code: string) => code in conflictBases,
    takeStoredValue,
  };
}
