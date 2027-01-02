import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { createTypeGroup } from "@/lib/masterdata/changeTypeGroups";
import { parseTypeGroup } from "@/lib/masterdata/typeGroups";

/** Creates a group with its types. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const group = parseTypeGroup(await request.json().catch(() => null));
  if (!group) return new NextResponse(null, { status: 400 });
  return answerWith(() => createTypeGroup(group));
}
