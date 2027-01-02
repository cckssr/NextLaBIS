import { NextResponse, type NextRequest } from "next/server";

import { parseText } from "@/lib/access/access";
import { createGroup } from "@/lib/access/changeAccess";
import { checkCode } from "@/lib/masterdata/typeSettings";
import { answerWith } from "@/lib/auth/answerWith";

/** Creates a group without members. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const body: unknown = await request.json().catch(() => null);
  const code = parseText(body, "code");
  if (!code || checkCode(code)) return new NextResponse(null, { status: 400 });
  return answerWith(() =>
    createGroup(code, parseText(body, "description") ?? ""),
  );
}
