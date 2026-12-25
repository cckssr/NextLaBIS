import { OPENBIS_TIMESTAMP_PERMID_REGEX } from "../../model/OpenBISModel";
import type {
  PropertyCodec,
  PropertyValidator,
  RawPropertyValue,
} from "../model";

/**
 * What an `OBJECT` field needs to know about an object it can reference:
 * enough to label it, search it and link to it. In Phase 1 the list comes
 * from mocks; in Phase 2 from an object search restricted to the property
 * type's `objectTypeCode`.
 */
export interface ObjectReferenceOption {
  /** Stable key; what the field writes. */
  permId: string;
  /** `/SPACE/PROJECT/CODE` (or `/SPACE/CODE`); changes when the object moves. */
  identifier: string;
  code: string;
  objectTypeCode: string;
  /** The object's `NAME` property, if it has one. */
  name?: string;
}

/**
 * Identifier forms of an object: `/CODE` (shared), `/SPACE/CODE`,
 * `/SPACE/PROJECT/CODE`, and components `/…/CONTAINER:CODE`.
 */
const OBJECT_IDENTIFIER_REGEX = /^(\/[A-Za-z0-9_.-]+){1,3}(:[A-Za-z0-9_.-]+)?$/;

export const OBJECT_ERRORS = {
  format: (raw: string) =>
    `"${raw}" is not an object reference (permId or identifier)`,
  notFound: (reference: string) => `Object not found: ${reference}`,
  wrongType: (code: string, actual: string, expected: string) =>
    `${code} is a ${actual}, expected a ${expected}`,
};

/** True when the text is an object permId or identifier. */
export function isObjectReference(text: string): boolean {
  return (
    OPENBIS_TIMESTAMP_PERMID_REGEX.test(text) ||
    OBJECT_IDENTIFIER_REGEX.test(text)
  );
}

/**
 * Codec for `OBJECT` properties. The typed value is the reference as text:
 * a permId (what the API returns, `SamplePermId`) or an identifier (what
 * older data and the mocks contain). The JSON-RPC API sends a reference as
 * a string in both its forms, so there is no separate native form; numbers,
 * booleans and lists are invalid. Serializing writes the reference as is;
 * the picker always sets a permId.
 */
export const objectCodec: PropertyCodec<string> = {
  parse(raw: RawPropertyValue) {
    if (raw === null || raw === "") return { ok: true, value: null };
    if (typeof raw !== "string")
      return { ok: false, error: OBJECT_ERRORS.format(String(raw)) };
    const text = raw.trim();
    if (text === "") return { ok: true, value: null };
    if (!isObjectReference(text))
      return { ok: false, error: OBJECT_ERRORS.format(text) };
    return { ok: true, value: text };
  },
  serialize(value) {
    return value;
  },
};

/**
 * Finds the object a reference points to, by permId or by identifier.
 * Identifiers compare case-insensitively, as openBIS codes do.
 */
export function findObjectReference(
  reference: string,
  objects: readonly ObjectReferenceOption[],
): ObjectReferenceOption | undefined {
  const upper = reference.toUpperCase();
  return objects.find(
    (object) =>
      object.permId === reference || object.identifier.toUpperCase() === upper,
  );
}

/**
 * Field-level validator for `OBJECT`: the reference must resolve to one of
 * the known objects and, if the property type restricts it, to an object of
 * `objectTypeCode`.
 */
export function objectReferenceValidator(
  objects: readonly ObjectReferenceOption[],
  objectTypeCode?: string,
): PropertyValidator<string> {
  return (value) => {
    if (value === null) return null;
    const object = findObjectReference(value, objects);
    if (!object) return OBJECT_ERRORS.notFound(value);
    if (objectTypeCode && object.objectTypeCode !== objectTypeCode)
      return OBJECT_ERRORS.wrongType(
        object.code,
        object.objectTypeCode,
        objectTypeCode,
      );
    return null;
  };
}

/** Route of an object's page. */
export function objectHref(object: ObjectReferenceOption): string {
  return `/object/${encodeURIComponent(object.permId)}`;
}
