/** Groups of object types, which openBIS has from version 7 on. */
import { isRecord } from "@/lib/entities/requestBody";
import { checkCode, type SettingErrors } from "./typeSettings";

export interface TypeGroup {
  code: string;
  /** Codes of the object types in it, in the order of the alphabet. */
  typeCodes: string[];
  /**
   * Why nobody can change it. openBIS looks for the code in upper case, so it
   * never finds a group whose code another program wrote in lower case.
   */
  lockedBecause?: "internal" | "lowerCase";
}

export interface TypeGroupSettings {
  code: string;
  typeCodes: string[];
}

export const EMPTY_TYPE_GROUP: TypeGroupSettings = { code: "", typeCodes: [] };

/** What to add and what to remove, so that changes of others stay. */
export interface MembershipChange {
  added: string[];
  removed: string[];
}

export interface TypeGroupChange extends MembershipChange {
  /** The new code; without it, the group keeps its own. */
  code?: string;
}

export const LOCK_LABELS = {
  internal: "Belongs to openBIS",
  lowerCase: "openBIS cannot change a code in lower case",
} as const;

export const getLock = (
  code: string,
  isInternal: boolean,
): TypeGroup["lockedBecause"] =>
  isInternal
    ? "internal"
    : code === code.toUpperCase()
      ? undefined
      : "lowerCase";

export const cleanTypeGroup = ({
  code,
  typeCodes,
}: TypeGroupSettings): TypeGroupSettings => ({
  code: code.trim().toUpperCase(),
  typeCodes,
});

export function checkTypeGroup({
  code,
}: TypeGroupSettings): SettingErrors<TypeGroupSettings> {
  const error = checkCode(code);
  return error ? { code: error } : {};
}

export function toMembershipChange(
  before: readonly string[],
  after: readonly string[],
): MembershipChange {
  return {
    added: after.filter((code) => !before.includes(code)),
    removed: before.filter((code) => !after.includes(code)),
  };
}

/** The codes after a change. */
export const withMembershipChange = (
  codes: readonly string[],
  { added, removed }: MembershipChange,
) =>
  [...new Set([...codes, ...added])]
    .filter((code) => !removed.includes(code))
    .sort((a, b) => a.localeCompare(b));

/** The codes of the groups that an object type is in. */
export const groupsOfType = (groups: readonly TypeGroup[], typeCode: string) =>
  groups
    .filter(({ typeCodes }) => typeCodes.includes(typeCode))
    .map(({ code }) => code);

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** `null` if the browser sent something else. */
export const parseTypeGroup = (body: unknown): TypeGroupSettings | null =>
  isRecord(body) && typeof body.code === "string" && isTextList(body.typeCodes)
    ? { code: body.code, typeCodes: body.typeCodes }
    : null;

/** `null` if the browser sent something else. */
export function parseTypeGroupChange(body: unknown): TypeGroupChange | null {
  if (!isRecord(body)) return null;
  const { code, added, removed } = body;
  return isTextList(added) &&
    isTextList(removed) &&
    (code === undefined || typeof code === "string")
    ? { code, added, removed }
    : null;
}
