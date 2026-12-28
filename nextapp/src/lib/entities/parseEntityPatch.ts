import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { EntityPatch, RelationPatch } from "./entityPatch";
import { isPropertyValues, isRecord, isTextList } from "./requestBody";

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
  properties: isPropertyValues,
  before: isPropertyValues,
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
