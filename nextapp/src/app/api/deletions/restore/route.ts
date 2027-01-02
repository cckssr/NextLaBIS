import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { restoreDeletion } from "@/lib/entities/runEntityAction";
import { readDeletionIds } from "@/lib/trash/readDeletionIds";

/**
 * Brings back what some deletions moved to the trash; the body has their ids.
 * The answer is an `EntityActionResult`.
 */
export async function POST(request: Request) {
  const ids = await readDeletionIds(request);
  if (ids instanceof NextResponse) return ids;
  return answerWith(() => restoreDeletion(...ids));
}
