import { NextResponse, type NextRequest } from "next/server";

import { parseText } from "@/lib/access/access";
import { createUser } from "@/lib/access/changeAccess";
import { answerWith } from "@/lib/auth/answerWith";

/** Adds a user. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const userId = parseText(await request.json().catch(() => null), "userId");
  if (!userId) return new NextResponse(null, { status: 400 });
  return answerWith(() => createUser(userId));
}
