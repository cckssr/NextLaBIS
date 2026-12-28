/** Checks of what a browser sent, shared by the routes that write. */
import type { RawPropertyValues } from "@/lib/properties/model";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isRawValue(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(isRawValue);
  return (
    value === null || ["string", "number", "boolean"].includes(typeof value)
  );
}

export const isPropertyValues = (value: unknown): value is RawPropertyValues =>
  isRecord(value) && Object.values(value).every(isRawValue);

export const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
