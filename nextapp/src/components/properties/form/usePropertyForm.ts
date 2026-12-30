import { useForm } from "@mantine/form";
import { useCallback, useMemo, useState } from "react";

import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import { rawToFieldState } from "@/lib/properties/form/fieldState";
import {
  findMissingMandatory,
  propertyFieldKey,
  toFormState,
  toPropertyPatch,
  type InvalidStoredValue,
} from "@/lib/properties/form/formValues";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import {
  parsePropertyDraft,
  planDraftRestore,
  PROPERTY_DRAFT_VERSION,
  toDraftEntries,
  type PropertyDraft,
  type PropertyDraftPlan,
  type UnrestorableChange,
} from "@/lib/properties/form/propertyDraft";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type { EntityPatch } from "@/lib/entities/entityPatch";
import type { PropertyProposal } from "@/lib/properties/form/propertyProposal";
import type { PropertySaveResult } from "@/lib/properties/form/propertySave";
import { useLocalDraft } from "@/components/shared/EntityEdit/useLocalDraft";

export const PROPERTY_FORM_ERRORS = {
  required: "Required",
  conflict:
    "Changed in openBIS in the meantime. Compare the values, then save again.",
} as const;

export interface UsePropertyFormOptions {
  /** Assignments of the entity type; keep the reference stable. */
  assignments: readonly PropertyAssignment[];
  /** Raw values as loaded. Read once: remount the form for another entity. */
  properties: RawPropertyValues;
  /** Objects the stored values refer to. */
  objects?: readonly ObjectReferenceOption[];
  /** Keeps unsaved changes in the browser under this key (`toDraftKey`). */
  draftKey?: string;
  /** Nothing can be restored into a frozen entity. */
  frozen?: boolean;
}

/** Always the same one, so that nothing depends on a new list. */
const NO_OBJECTS: readonly ObjectReferenceOption[] = [];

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
  objects = NO_OBJECTS,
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
  // Fields the user has left: from then on their errors are shown.
  const [leftFields, setLeftFields] = useState<Record<string, true>>({});
  // A save was blocked: show the errors of all fields.
  const [saveBlocked, setSaveBlocked] = useState(false);
  // Objects the user chose for OBJECT properties. They stay when a change is
  // undone, because it can come back.
  const [picked, setPicked] = useState<ObjectReferenceOption[]>([]);
  const knownObjects = useMemo(
    () => (picked.length > 0 ? [...objects, ...picked] : objects),
    [objects, picked],
  );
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

  /** An object was chosen; its permId follows as value. */
  const addObject = useCallback((object: ObjectReferenceOption) => {
    setPicked((current) => [object, ...current]);
  }, []);

  const leaveField = useCallback((key: string) => {
    setLeftFields((current) =>
      key in current ? current : { ...current, [key]: true },
    );
  }, []);

  /** Mandatory properties without a value, whether shown as error or not. */
  const missing = useMemo(
    () =>
      new Set(
        findMissingMandatory(assignments, { values: form.values, invalid })
          // Text that does not parse is reported as such, not as missing.
          .filter((key) => !(key in inputErrors)),
      ),
    [assignments, form.values, invalid, inputErrors],
  );

  const patch = useMemo(
    () =>
      toPropertyPatch(assignments, stored, { values: form.values, invalid }),
    [assignments, stored, form.values, invalid],
  );

  /**
   * Errors to show, by field key: of a field's own checks once the user has
   * left it or tried to save, and those of the server.
   */
  const serverErrors = form.errors;
  const errors = useMemo(() => {
    const shown: Record<string, string> = {};
    for (const [key, error] of Object.entries(serverErrors)) {
      if (typeof error === "string") shown[key] = error;
    }
    const isShown = (key: string) => saveBlocked || key in leftFields;
    for (const key of missing) {
      if (isShown(key)) shown[key] = PROPERTY_FORM_ERRORS.required;
    }
    for (const [key, error] of Object.entries(inputErrors)) {
      if (isShown(key)) shown[key] = error;
    }
    return shown;
  }, [serverErrors, saveBlocked, leftFields, missing, inputErrors]);

  /** Keys of changed fields. Input that does not parse is not in the patch. */
  const changedKeys = useMemo(
    () =>
      new Set([
        ...Object.keys(patch).map(propertyFieldKey),
        ...Object.keys(inputErrors),
      ]),
    [patch, inputErrors],
  );

  const setInputText = useCallback((key: string, text: string) => {
    setInputTexts((current) => ({ ...current, [key]: text }));
  }, []);

  /** Input that does not parse, by field key. */
  const unparsedInputs = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(inputErrors).map(([key, error]) => [
          key,
          { text: inputTexts[key] ?? "", error },
        ]),
      ),
    [inputErrors, inputTexts],
  );

  const changes = useMemo<Omit<PropertyDraft, "savedAt"> | null>(() => {
    const entries = toDraftEntries(
      assignments,
      { ...storedRaw, ...conflictBases },
      patch,
      unparsedInputs,
      picked,
    );
    return (
      entries && {
        version: PROPERTY_DRAFT_VERSION,
        properties: entries,
      }
    );
  }, [assignments, storedRaw, conflictBases, patch, unparsedInputs, picked]);

  const draft = useLocalDraft({
    draftKey,
    changes,
    parse: parsePropertyDraft,
    planRestore: (found: PropertyDraft) =>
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
    setPicked(
      Object.values(restore).flatMap(({ object }) => (object ? [object] : [])),
    );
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

  /**
   * Puts a value from elsewhere into its field, as if the user had entered it.
   * Returns `false` if the property cannot be edited.
   */
  function propose({ code, value, objects: referred }: PropertyProposal) {
    const assignment = assignments.find((a) => a.propertyType.code === code);
    const codec = assignment && getPropertyCodec(assignment.propertyType);
    if (!codec) return false;
    // Neither the stored value nor the new one may be locked.
    for (const raw of [storedRaw[code], value])
      if (getPropertyLock(assignment, raw) !== null) return false;
    const key = propertyFieldKey(code);
    const field = rawToFieldState(codec, value);
    if (field.invalidValue === undefined) setValue(key, field.value);
    else {
      // Shown with its error, so that the user can correct it.
      const { invalidValue: text, error = "" } = field;
      form.setFieldValue(key, null);
      setInvalid((current) => ({ ...current, [key]: { text, error } }));
      setInputErrors((current) => ({ ...current, [key]: error }));
      setInputText(key, text);
    }
    setPicked((current) => [...referred, ...current]);
    restartField(key);
    return true;
  }

  function restartField(key: string) {
    setFieldRevisions((current) => ({
      ...current,
      [key]: (current[key] ?? 0) + 1,
    }));
  }

  /**
   * Goes back to the value stored in openBIS: undoes the change of one field,
   * or resolves a conflict.
   */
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
    restartField(key);
  }

  function resetStatus() {
    form.clearErrors();
    setInputErrors({});
    setInputTexts({});
    setConflictBases({});
    setUnrestorable([]);
    setSaveBlocked(false);
    setLeftFields({});
    setRevision((current) => current + 1);
  }

  /** Returns a function that brings the discarded changes back. */
  function discard(): () => void {
    form.setValues(stored.values);
    setInvalid(stored.invalid);
    resetStatus();
    return () => {
      form.setValues(form.values);
      form.setErrors(serverErrors);
      // The fields start over and get their unparsed text as invalid value.
      setInvalid({ ...invalid, ...unparsedInputs });
      setInputErrors(inputErrors);
      setInputTexts(inputTexts);
      setConflictBases(conflictBases);
      setUnrestorable(unrestorable);
      setLeftFields(leftFields);
      setSaveBlocked(saveBlocked);
      setRevision((current) => current + 1);
    };
  }

  /** Validates; returns the changes, or `null` if an error blocks saving. */
  function prepare(): EntityPatch | null {
    // Those of an earlier answer of the server.
    form.clearErrors();
    if (missing.size > 0 || Object.keys(inputErrors).length > 0) {
      setSaveBlocked(true);
      return null;
    }
    const codes = Object.keys(patch);
    if (codes.length === 0) return {};
    return {
      properties: patch,
      before: Object.fromEntries(
        codes.map((code) => [code, storedRaw[code] ?? null]),
      ),
    };
  }

  /**
   * Takes over the saved values, or shows the errors at their fields.
   * Returns the messages of properties that have no input.
   */
  function applyResult(result: PropertySaveResult): string[] {
    if (result.ok) {
      setStored({ values: form.values, invalid });
      setStoredRaw({ ...storedRaw, ...patch });
      resetStatus();
      return [];
    }
    const fieldErrors: Record<string, string> = {};
    const messages: string[] = [];
    for (const [code, message] of Object.entries(result.propertyErrors ?? {})) {
      const assignment = assignments.find((a) => a.propertyType.code === code);
      if (assignment && getPropertyLock(assignment) === null) {
        fieldErrors[propertyFieldKey(code)] = message;
      } else {
        // E.g. a hidden property.
        messages.push(`${assignment?.propertyType.label ?? code}: ${message}`);
      }
    }
    form.setErrors(fieldErrors);
    if (takeConflicts(result.propertyConflicts ?? {})) {
      messages.push(PROPERTY_FORM_ERRORS.conflict);
    }
    return messages;
  }

  /**
   * Moves the stored values on to those in openBIS now. The user's value
   * stays in the field, next to the new one.
   */
  function takeConflicts(conflicts: RawPropertyValues): boolean {
    const codes = Object.keys(conflicts);
    if (codes.length === 0) return false;
    const fresh = toFormState(assignments, conflicts);
    const next = {
      values: { ...stored.values },
      invalid: { ...stored.invalid },
    };
    const bases = { ...conflictBases };
    for (const code of codes) {
      const key = propertyFieldKey(code);
      next.values[key] = fresh.values[key];
      delete next.invalid[key];
      if (key in fresh.invalid) next.invalid[key] = fresh.invalid[key];
      // Keep the value the user started from, for the local draft.
      if (!(code in bases)) bases[code] = storedRaw[code] ?? null;
    }
    setStored(next);
    setStoredRaw({ ...storedRaw, ...conflicts });
    setConflictBases(bases);
    return true;
  }

  return {
    values: form.values,
    invalid,
    errors,
    changedKeys,
    /** Raw values as stored in openBIS, as far as the form knows. */
    storedRaw,
    /** Objects that values refer to, stored and new ones. */
    objects: knownObjects,
    addObject,
    /** Changes when the field has to start over; goes into its `key`. */
    getRevision: (key: string) => `${revision}-${fieldRevisions[key] ?? 0}`,
    setValue,
    /** The user has left a field: show its errors from now on. */
    leaveField,
    setInputError,
    setInputText,
    discard,
    prepare,
    applyResult,
    /** A draft of an earlier visit, waiting for the user's decision. */
    foundDraft: draft.found,
    restoreDraft,
    discardFoundDraft: draft.discardFound,
    draftStatus: draft.status,
    draftLoading: draft.loading,
    /** Changes the restored draft had but the form cannot take. */
    unrestorable,
    /** Restored properties whose value in openBIS changed since the draft. */
    hasConflict: (code: string) => code in conflictBases,
    takeStoredValue,
    propose,
  };
}
