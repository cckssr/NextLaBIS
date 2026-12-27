/** Local drafts are deleted after this time. */
export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** What every local draft has, whatever part of an entity it is of. */
export interface LocalDraft {
  /** Epoch ms. */
  savedAt: number;
}

/** True for a draft older than `DRAFT_MAX_AGE_MS`. */
export function isExpiredDraft(stored: unknown, now: number): boolean {
  if (typeof stored !== "object" || stored === null) return false;
  const { savedAt } = stored as Partial<LocalDraft>;
  return typeof savedAt === "number" && now - savedAt > DRAFT_MAX_AGE_MS;
}
