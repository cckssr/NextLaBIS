import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { deleteForGood } from "@/lib/trash/deleteForGood";
import { readDeletionIds } from "@/lib/trash/readDeletionIds";

/**
 * Deletes what some deletions moved to the trash for good; the body has their
 * ids. The answer is a `FinalDeletionResult`.
 */
export async function POST(request: Request) {
  const ids = await readDeletionIds(request);
  if (ids instanceof NextResponse) return ids;
  return answerWith(() => deleteForGood(...ids));
}
