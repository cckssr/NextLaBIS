import { NextResponse, type NextRequest } from "next/server";

import { parseGroupChanges } from "@/lib/access/access";
import { changeGroup, deleteGroup } from "@/lib/access/changeAccess";
import { answerWith } from "@/lib/auth/answerWith";

interface Context {
  params: Promise<{ groupCode: string }>;
}

/** Changes the description or the members. The answer is a `TypeChangeResult`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { groupCode } = await params;
  const changes = parseGroupChanges(await request.json().catch(() => null));
  if (!changes) return new NextResponse(null, { status: 400 });
  return answerWith(() => changeGroup(groupCode, changes));
}

/** Deletes a group with its roles. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { groupCode } = await params;
  return answerWith(() => deleteGroup(groupCode));
}
