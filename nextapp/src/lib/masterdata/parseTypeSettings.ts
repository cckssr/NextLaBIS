import { isRecord } from "@/lib/entities/requestBody";
import {
  DATA_TYPES,
  EMPTY_ENTITY_TYPE,
  EMPTY_PROPERTY_TYPE,
  type EntityTypeSettings,
  type PropertyTypeSettings,
} from "./typeSettings";

/** Settings that can be unset; the others keep the type of their example. */
const NULLABLE = ["vocabularyCode", "objectTypeCode", "validationPlugin"];

function isSetting(example: object, key: string, value: unknown): boolean {
  if (!(key in example)) return false;
  if (key === "dataType")
    return (DATA_TYPES as readonly unknown[]).includes(value);
  if (NULLABLE.includes(key))
    return value === null || typeof value === "string";
  return typeof value === typeof example[key as keyof typeof example];
}

function parse<T extends object>(example: T, body: unknown): Partial<T> | null {
  return isRecord(body) &&
    Object.entries(body).every(([key, value]) => isSetting(example, key, value))
    ? (body as Partial<T>)
    : null;
}

function parseAll<T extends object>(example: T, body: unknown): T | null {
  const settings = parse(example, body);
  return settings && Object.keys(example).every((key) => key in settings)
    ? (settings as T)
    : null;
}

/** All settings of a new one; `null` if the browser sent something else. */
export const parsePropertyType = (body: unknown) =>
  parseAll<PropertyTypeSettings>(EMPTY_PROPERTY_TYPE, body);
/** With the code of the type it is a copy of, if it is one. */
export function parseNewEntityType(
  body: unknown,
): { settings: EntityTypeSettings; copyOf?: string } | null {
  if (!isRecord(body)) return null;
  const { copyOf } = body;
  const settings = parseAll<EntityTypeSettings>(
    EMPTY_ENTITY_TYPE,
    body.settings,
  );
  return settings && (copyOf === undefined || typeof copyOf === "string")
    ? { settings, copyOf }
    : null;
}

/** Only the settings that change; the code never does. */
export const parsePropertyTypeChanges = (body: unknown) =>
  withoutCode(parse<PropertyTypeSettings>(EMPTY_PROPERTY_TYPE, body));
export const parseEntityTypeChanges = (body: unknown) =>
  withoutCode(parse<EntityTypeSettings>(EMPTY_ENTITY_TYPE, body));

const withoutCode = <T extends { code: string }>(changes: Partial<T> | null) =>
  changes && !("code" in changes) ? changes : null;
