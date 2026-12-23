/**
 * Conversion between the raw property values of an entity and the values of
 * its form, independent of React and of the form library.
 */
import { getPropertyCodec } from "./codecRegistry";
import { rawToFieldState } from "./fieldState";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyValue,
  RawPropertyValues,
} from "./model";
import { getPropertyLock } from "./propertyAccess";
import { getRawPropertyValue, normalizeRawValue } from "./rawPropertyValue";

const FIELD_KEY_PREFIX = "p:";

/**
 * Form key of a property. Property codes may contain ".", which
 * `@mantine/form` reads as a nested path, so "." becomes ":" (not allowed in
 * codes, hence reversible). The prefix keeps a code from being a name
 * Mantine rejects, e.g. `constructor`.
 */
export function propertyFieldKey(code: string): string {
  return FIELD_KEY_PREFIX + code.replaceAll(".", ":");
}

/** Reverses `propertyFieldKey`. */
export function codeFromFieldKey(key: string): string {
  return key.slice(FIELD_KEY_PREFIX.length).replaceAll(":", ".");
}

/** A stored value that does not parse, and why. */
export interface InvalidStoredValue {
  text: string;
  error: string;
}

/** State of an entity's property form; both maps use `propertyFieldKey`. */
export interface PropertyFormState {
  /** Typed values, `null` when unset. */
  values: Record<string, unknown>;
  /**
   * Stored values that do not parse; their typed value is `null`. The form
   * removes an entry once the user replaces or clears the value.
   */
  invalid: Record<string, InvalidStoredValue>;
}

/**
 * Parses the raw values of an entity into form state. Properties without a
 * codec are left out: they are shown from their raw value.
 */
export function toFormState(
  assignments: readonly PropertyAssignment[],
  raw: RawPropertyValues,
): PropertyFormState {
  const state: PropertyFormState = { values: {}, invalid: {} };
  for (const { propertyType } of assignments) {
    const codec = getPropertyCodec(propertyType);
    if (!codec) continue;
    const key = propertyFieldKey(propertyType.code);
    const field = rawToFieldState(
      codec,
      getRawPropertyValue(raw, propertyType.code),
    );
    state.values[key] = field.value;
    if (field.invalidValue !== undefined) {
      state.invalid[key] = {
        text: field.invalidValue,
        error: field.error ?? "",
      };
    }
  }
  return state;
}

/**
 * The raw values to send to openBIS: only properties the user changed, by
 * code, `null` to unset one. Everything else is left out and therefore stays
 * as stored, including locked properties and invalid stored values the user
 * did not touch.
 */
export function toPropertyPatch(
  assignments: readonly PropertyAssignment[],
  initial: PropertyFormState,
  current: PropertyFormState,
): RawPropertyValues {
  const patch: RawPropertyValues = {};
  for (const assignment of assignments) {
    const { propertyType } = assignment;
    const codec = getPropertyCodec(propertyType);
    if (!codec || getPropertyLock(assignment) !== null) continue;
    const key = propertyFieldKey(propertyType.code);
    const before = initial.values[key] ?? null;
    const after = current.values[key] ?? null;
    // Clearing an invalid stored value is a change, although both are null.
    const clearedInvalid = key in initial.invalid && !(key in current.invalid);
    if (after !== before || clearedInvalid) {
      patch[propertyType.code] = codec.serialize(after);
    }
  }
  return patch;
}

/**
 * Field keys of mandatory properties the user still has to fill in. Locked
 * properties are left out, because the user could not fix them, and so are
 * invalid stored values: the property is set.
 */
export function findMissingMandatory(
  assignments: readonly PropertyAssignment[],
  state: PropertyFormState,
): string[] {
  return assignments
    .filter((a) => a.mandatory && getPropertyLock(a) === null)
    .map((a) => propertyFieldKey(a.propertyType.code))
    .filter((key) => (state.values[key] ?? null) === null)
    .filter((key) => !(key in state.invalid));
}

/**
 * True when two raw values of a property mean the same, e.g. `"42"` and `42`,
 * or one instant written with two offsets. Tells whether a property changed
 * on the server since it was loaded. When unsure it returns false, so the
 * user is asked rather than a change overlooked: an object referenced once by
 * permId and once by identifier counts as different.
 */
export function isSamePropertyValue(
  propertyType: PropertyTypeDefinition,
  a: RawPropertyValue | undefined,
  b: RawPropertyValue | undefined,
): boolean {
  const rawA = normalizeRawValue(a);
  const rawB = normalizeRawValue(b);
  if (toComparableText(rawA) === toComparableText(rawB)) return true;

  const codec = getPropertyCodec(propertyType);
  if (!codec) return false;
  const parsedA = codec.parse(rawA);
  const parsedB = codec.parse(rawB);
  if (!parsedA.ok || !parsedB.ok) return false;
  if (parsedA.value === null || parsedB.value === null) {
    return parsedA.value === parsedB.value;
  }

  switch (propertyType.dataType) {
    case "INTEGER":
      // Beyond 2^53 different integers parse to the same number.
      return (
        Number.isSafeInteger(parsedA.value) && parsedA.value === parsedB.value
      );
    case "TIMESTAMP":
      return (
        Date.parse(String(parsedA.value)) === Date.parse(String(parsedB.value))
      );
    default:
      return parsedA.value === parsedB.value;
  }
}

/** Text of a raw value in which `42` and `"42"` are equal, also in lists. */
function toComparableText(raw: RawPropertyValue): string {
  if (Array.isArray(raw)) {
    return JSON.stringify(
      raw.map((item) =>
        Array.isArray(item) ? item.map(String) : String(item),
      ),
    );
  }
  return raw === null ? "null" : JSON.stringify(String(raw));
}
