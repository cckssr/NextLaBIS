import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import {
  changeTypeGroup,
  deleteTypeGroup,
} from "@/lib/masterdata/changeTypeGroups";
import { parseTypeGroupChange } from "@/lib/masterdata/typeGroups";

interface Context {
  params: Promise<{ groupCode: string }>;
}

/** Changes its code and its types. The answer is a `TypeChangeResult`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { groupCode } = await params;
  const change = parseTypeGroupChange(await request.json().catch(() => null));
  if (!change) return new NextResponse(null, { status: 400 });
  return answerWith(() => changeTypeGroup(groupCode, change));
}

/** Deletes it; its types stay. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { groupCode } = await params;
  return answerWith(() => deleteTypeGroup(groupCode));
}
