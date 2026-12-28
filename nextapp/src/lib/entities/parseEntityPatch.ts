import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { RawPropertyValues } from "@/lib/properties/model";
import type { EntityPatch, RelationPatch } from "./entityPatch";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isRawValue(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(isRawValue);
  return (
    value === null || ["string", "number", "boolean"].includes(typeof value)
  );
}

const isValues = (value: unknown): value is RawPropertyValues =>
  isRecord(value) && Object.values(value).every(isRawValue);

const isTextList = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const isRelation = (value: unknown): value is RelationPatch =>
  isRecord(value) && isTextList(value.add) && isTextList(value.remove);

/** What each kind can have in a patch, besides `before`. */
const FIELDS: Record<OpenbisEntityKind, (keyof EntityPatch)[]> = {
  SPACE: ["description"],
  PROJECT: ["description"],
  COLLECTION: ["properties"],
  OBJECT: ["properties", "parents", "children"],
  DATASET: ["properties"],
};

const CHECKS: Record<keyof EntityPatch, (value: unknown) => boolean> = {
  properties: isValues,
  before: isValues,
  description: (value) => value === null || typeof value === "string",
  parents: isRelation,
  children: isRelation,
};

/**
 * Reads the changes a browser sent.
 *
 * @returns `null` if they are no patch for an entity of this kind
 */
export function parseEntityPatch(
  kind: OpenbisEntityKind,
  body: unknown,
): EntityPatch | null {
  if (!isRecord(body)) return null;
  const allowed: string[] = ["before", ...FIELDS[kind]];
  const isValid = Object.entries(body).every(
    ([field, value]) =>
      allowed.includes(field) && CHECKS[field as keyof EntityPatch](value),
  );
  return isValid ? (body as EntityPatch) : null;
}
