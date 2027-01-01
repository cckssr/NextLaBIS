import type { RawPropertyValues } from "../model";

/**
 * Outcome of saving a property patch. openBIS checks patterns, uniqueness and
 * validation scripts itself, so a save can fail although the form was valid.
 */
export type PropertySaveResult =
  | { ok: true }
  | {
      ok: false;
      /** Concerns the whole entity, e.g. a validation script's message. */
      formError?: string;
      /** Of an error on the server: leads to the entry in its log. */
      errorCode?: string;
      /** Messages by property code. */
      propertyErrors?: Record<string, string>;
      /**
       * Properties someone else changed in the meantime, with their value in
       * openBIS now. The user compares both values and decides.
       */
      propertyConflicts?: RawPropertyValues;
    };

/** Saves the changed properties of an entity (see `toPropertyPatch`). */
export type SaveProperties = (
  patch: RawPropertyValues,
) => Promise<PropertySaveResult>;
