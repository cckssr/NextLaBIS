// The bodies of `/api/entities/<kind>/<id>/freeze` and `…/tags`, checked
// before they are used.

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { FREEZE_FLAGS, type FreezeFlag } from "./freezeState";
import { validateTag, type TagPatch } from "./tags";

const isTexts = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** The flags; `null` if one is unknown or belongs to another kind. */
export function parseFreezeFlags(
  kind: OpenbisEntityKind,
  body: unknown,
): FreezeFlag[] | null {
  if (!isTexts(body)) return null;
  const flags = FREEZE_FLAGS[kind].filter((flag) => body.includes(flag));
  return flags.length === body.length ? flags : null;
}

/** `null` if something is missing, or openBIS would refuse a tag. */
export function parseTagPatch(body: unknown): TagPatch | null {
  if (typeof body !== "object" || body === null) return null;
  const { add, remove } = body as Partial<Record<keyof TagPatch, unknown>>;
  if (!isTexts(add) || !isTexts(remove)) return null;
  const isValid = [...add, ...remove].every((tag) => validateTag(tag) === null);
  return isValid ? { add, remove } : null;
}
