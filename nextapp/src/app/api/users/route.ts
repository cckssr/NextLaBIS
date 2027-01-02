import { NextResponse, type NextRequest } from "next/server";

import { parseNewUsers } from "@/lib/access/access";
import { createUsers } from "@/lib/access/changeAccess";
import { answerWith } from "@/lib/auth/answerWith";

/** Adds users, and can put them into a group. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const users = parseNewUsers(await request.json().catch(() => null));
  if (!users) return new NextResponse(null, { status: 400 });
  return answerWith(() => createUsers(users));
}
