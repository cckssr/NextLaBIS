import { NextResponse } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { restoreDeletion } from "@/lib/entities/runEntityAction";

/** Undoes a deletion that is in the trash. The answer is an `EntityActionResult`. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { id } = await params;
  return answerWith(() => restoreDeletion(id));
}
