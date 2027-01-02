import { NextResponse, type NextRequest } from "next/server";

import { parseNewRole } from "@/lib/access/access";
import { assignRole } from "@/lib/access/changeAccess";
import { answerWith } from "@/lib/auth/answerWith";

/** Gives a role to a user or a group. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const role = parseNewRole(await request.json().catch(() => null));
  if (!role) return new NextResponse(null, { status: 400 });
  return answerWith(() => assignRole(role));
}
