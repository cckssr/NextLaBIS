import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { setSpaceUse } from "@/lib/eln/changeInventory";
import { isSpaceUse } from "@/lib/eln/inventory";

/** Moves a space to the inventory or the lab notebook. The answer is a `ChangeResult`. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ spaceCode: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const body: { use?: unknown } | null = await request.json().catch(() => null);
  const use = body?.use;
  if (!isSpaceUse(use)) return new NextResponse(null, { status: 400 });
  const { spaceCode } = await params;
  return answerWith(() => setSpaceUse(spaceCode, use));
}
