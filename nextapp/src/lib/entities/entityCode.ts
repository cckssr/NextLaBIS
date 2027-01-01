/** Rules of openBIS for the codes of all entities. */
import type { CreatableKind } from "./newEntity";

/** openBIS stores codes in uppercase, so the user sees that while typing. */
export function normalizeEntityCode(input: string): string {
  return input.trim().toUpperCase();
}

/**
 * Why openBIS would reject the code, or `null`. An empty one passes, because
 * openBIS generates the codes of some kinds.
 */
export function validateEntityCode(code: string): string | null {
  return /^[A-Z0-9_.-]*$/.test(code)
    ? null
    : "Use only letters without accents, digits, “_”, “-”, and “.”";
}

const PLACE_OF_CODES: Record<CreatableKind | "SPACE", string> = {
  SPACE: "server",
  PROJECT: "space",
  COLLECTION: "project",
  OBJECT: "project",
};

/** Why openBIS refuses a code that another entity has. */
export const takenCodeError = (kind: CreatableKind | "SPACE", code: string) =>
  `There is already ${kind === "OBJECT" ? "an" : "a"} ${kind.toLowerCase()} ${code} ${kind === "SPACE" ? "on" : "in"} this ${PLACE_OF_CODES[kind]}`;
