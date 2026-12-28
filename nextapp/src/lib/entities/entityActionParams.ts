// The bodies of `/api/entities/<kind>/<id>/freeze`, `…/tags`, `…/move`, and
// `…/delete`, checked before they are used.

import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import {
  FREEZE_FLAGS,
  hasFreezableFiles,
  ONLY_FILES,
  type FreezeScope,
} from "./freezeState";
import { PLACE_KINDS, type MovableKind, type PlaceRef } from "./movePlace";
import { validateTag, type TagPatch } from "./tags";

const isTexts = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** What to freeze; `null` if it is unknown or belongs to another kind. */
export function parseFreezeScope(
  kind: OpenbisEntityKind,
  body: unknown,
): FreezeScope | null {
  if (body === ONLY_FILES) return hasFreezableFiles(kind) ? ONLY_FILES : null;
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

/** The new place; `null` if entities of the kind cannot be there. */
export function parsePlace(kind: MovableKind, body: unknown): PlaceRef | null {
  if (typeof body !== "object" || body === null) return null;
  const { kind: placeKind, permId } = body as Partial<
    Record<keyof PlaceRef, unknown>
  >;
  const found = PLACE_KINDS[kind].find((k) => k === placeKind);
  return found && typeof permId === "string" && permId !== ""
    ? { kind: found, permId: permId as PlaceRef["permId"] }
    : null;
}

/** Why something is deleted; `null` without a text. */
export function parseReason(body: unknown): string | null {
  return typeof body === "string" ? body.trim() || null : null;
}
