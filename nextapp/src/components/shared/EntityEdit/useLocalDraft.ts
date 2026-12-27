import { useCallback, useEffect, useRef, useState } from "react";

import { isExpiredDraft, type LocalDraft } from "@/lib/drafts/draftAge";
import {
  deleteDraft,
  deleteExpiredDrafts,
  readDraft,
  writeDraft,
  writeDraftOnLeave,
} from "@/lib/drafts/draftStore";

/** Pause in typing after which the draft is written. */
const WRITE_DELAY_MS = 1000;

/** Longest time without a write while the user keeps typing. */
const MAX_WRITE_DELAY_MS = 5000;

/** A draft from an earlier visit the user has not decided about yet. */
export interface FoundDraft<P> {
  savedAt: number;
  plan: P;
}

/**
 * @template D - The draft as stored
 * @template P - What restoring it would do
 */
export interface UseLocalDraftOptions<D extends LocalDraft, P> {
  /** Key of the draft (`toDraftKey`); without one nothing is stored. */
  draftKey?: string;
  /** Unsaved changes, `null` when there are none. Keep it memoized. */
  changes: Omit<D, "savedAt"> | null;
  /** Reads what the browser returned; `null` unless it is a usable draft. */
  parse: (stored: unknown, now: number) => D | null;
  /**
   * Compares a stored draft with the entity as loaded; `null` if nothing is
   * left to restore.
   */
  planRestore: (draft: D) => P | null;
}

/**
 * Keeps the unsaved changes of a part of the edit mode in the browser
 * (decision 40 in "Properties/Introduction"): writes them shortly after each
 * change and when the page is hidden or left, and deletes them once nothing is
 * unsaved.
 *
 * While `found` is set nothing is written, so an old draft is never
 * overwritten before the user decided about it.
 */
export function useLocalDraft<D extends LocalDraft, P>({
  draftKey,
  changes,
  parse,
  planRestore,
}: UseLocalDraftOptions<D, P>) {
  const [loaded, setLoaded] = useState(false);
  const [found, setFound] = useState<FoundDraft<P> | null>(null);
  const [status, setStatus] = useState<"none" | "kept" | "failed">("none");
  // A draft of this part is stored; other tabs may have their own.
  const owned = useRef(false);
  const unwrittenSince = useRef<number | null>(null);
  const flush = useRef<(() => void) | null>(null);
  // The entity as loaded; the part reads it once, too.
  const [{ read, plan }] = useState({ read: parse, plan: planRestore });

  useEffect(() => {
    if (!draftKey) return;
    let cancelled = false;
    async function load(key: string) {
      try {
        const now = Date.now();
        const draft = read(await readDraft(key), now);
        const restorePlan = draft && plan(draft);
        if (draft && !restorePlan) await deleteDraft(key);
        if (cancelled) return;
        if (draft && restorePlan) {
          setFound({ savedAt: draft.savedAt, plan: restorePlan });
        }
        void deleteExpiredDrafts((d) => isExpiredDraft(d, now)).catch(() => {});
      } catch {
        // No storage. If writing works nevertheless, it says so.
        setStatus("failed");
      }
      if (!cancelled) setLoaded(true);
    }
    void load(draftKey);
    return () => {
      cancelled = true;
    };
  }, [draftKey, read, plan]);

  // Leaving the page inside the app. Declared before the effect below, whose
  // cleanup would clear `flush` first.
  useEffect(() => () => flush.current?.(), []);

  useEffect(() => {
    if (!draftKey || !loaded || found) return;
    if (changes === null) {
      unwrittenSince.current = null;
      if (owned.current) {
        owned.current = false;
        deleteDraft(draftKey).then(
          () => setStatus("none"),
          () => {},
        );
      }
      return;
    }

    const toDraft = () => ({ ...changes, savedAt: Date.now() });
    let started = false;
    let stored = false;
    function write() {
      if (started || !draftKey) return;
      started = true;
      owned.current = true;
      unwrittenSince.current = null;
      writeDraft(draftKey, toDraft()).then(
        () => {
          stored = true;
          setStatus("kept");
        },
        () => setStatus("failed"),
      );
    }
    function writeOnLeave() {
      if (stored || !draftKey) return;
      try {
        writeDraftOnLeave(draftKey, toDraft());
        owned.current = true;
        // `visibilitychange` follows and must not replace it.
        started = true;
      } catch {
        // Full or blocked: the other storage may still take it.
        write();
      }
    }
    function writeWhenHidden() {
      if (document.visibilityState === "hidden") write();
    }

    unwrittenSince.current ??= performance.now();
    const waited = performance.now() - unwrittenSince.current;
    const delay = Math.max(
      0,
      Math.min(WRITE_DELAY_MS, MAX_WRITE_DELAY_MS - waited),
    );
    const timer = setTimeout(write, delay);
    document.addEventListener("visibilitychange", writeWhenHidden);
    window.addEventListener("pagehide", writeOnLeave);
    flush.current = write;
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", writeWhenHidden);
      window.removeEventListener("pagehide", writeOnLeave);
      flush.current = null;
    };
  }, [draftKey, loaded, found, changes]);

  /** The user took over the found draft: this part owns it from now on. */
  const acceptFound = useCallback(() => {
    owned.current = true;
    setFound(null);
  }, []);

  const discardFound = useCallback(() => {
    if (draftKey) deleteDraft(draftKey).catch(() => {});
    setFound(null);
  }, [draftKey]);

  return {
    found,
    /** Whether a draft may still be found. */
    loading: draftKey !== undefined && !loaded,
    // Leaving the page writes them, too.
    status:
      status === "none" && changes && draftKey && loaded && !found
        ? ("pending" as const)
        : status,
    acceptFound,
    discardFound,
  };
}
