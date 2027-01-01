import { isRecord, isTextList } from "@/lib/entities/requestBody";
import type { TypeField, TypeFieldPatch } from "./typeFields";

const PATTERN_TYPES: unknown[] = ["NONE", "PATTERN", "RANGES", "VALUES"];

const isField = (value: unknown): value is TypeField =>
  isRecord(value) &&
  ["code", "section", "pattern"].every(
    (key) => typeof value[key] === "string",
  ) &&
  ["mandatory", "showInEditView", "unique"].every(
    (key) => typeof value[key] === "boolean",
  ) &&
  PATTERN_TYPES.includes(value.patternType);

const isFieldList = (value: unknown): value is TypeField[] =>
  Array.isArray(value) &&
  value.every(isField) &&
  new Set(value.map(({ code }) => code)).size === value.length;

/**
 * Reads the change of a type that a browser sent.
 *
 * @returns `null` if it is none
 */
export function parseTypeFieldPatch(body: unknown): TypeFieldPatch | null {
  if (!isRecord(body) || !isRecord(body.answers)) return null;
  const { base, fields } = body;
  const { initialValues, deleteValuesOf, ignoresTrash } = body.answers;
  return isFieldList(base) &&
    isFieldList(fields) &&
    isRecord(initialValues) &&
    Object.values(initialValues).every((value) => typeof value === "string") &&
    isTextList(deleteValuesOf) &&
    typeof ignoresTrash === "boolean"
    ? {
        base,
        fields,
        answers: {
          initialValues: initialValues as Record<string, string>,
          deleteValuesOf,
          ignoresTrash,
        },
      }
    : null;
}
