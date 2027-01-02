import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { showDone } from "./UndoNotice.client";

interface InstantChange {
  send: () => Promise<TypeChangeResult>;
  /** What has happened then. */
  done: string;
  /** Takes it back; gets the code of the result. */
  undo?: (code: string) => Promise<TypeChangeResult>;
  /** Precedes the reason of a refusal, e.g. the name of the user. */
  subject?: string;
}

/**
 * Saves a change at once, without a form, e.g. a new role. A notification
 * offers to undo it, and the page loads again.
 */
export function useInstantChange() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  // A changed role has a new id, so the old rows must not be used any more.
  const [refreshing, startRefresh] = useTransition();
  const [failure, setFailure] = useState<{ text: string; code?: string }>();
  const refresh = () => startRefresh(() => router.refresh());

  /** @returns Whether it worked */
  async function change({ send, done, undo, subject }: InstantChange) {
    setSending(true);
    setFailure(undefined);
    let hasWorked = false;
    try {
      const result = await send();
      hasWorked = result.ok;
      if (result.ok) {
        showDone(
          done,
          undo &&
            (async () => {
              const undone = await undo(result.code);
              if (undone.ok) refresh();
              return undone;
            }),
        );
        refresh();
      } else {
        const reason = result.formError ?? "The server refused the change.";
        setFailure({
          text: subject ? `${subject}: ${reason}` : reason,
          code: result.errorCode,
        });
      }
    } catch {
      setFailure({ text: "The server did not answer. Load the page again." });
    }
    setSending(false);
    return hasWorked;
  }

  return { change, failure, setFailure, isPending: sending || refreshing };
}
