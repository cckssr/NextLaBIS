import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { createEntityType } from "@/lib/masterdata/changeTypes";
import { parseEntityType } from "@/lib/masterdata/parseTypeSettings";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

/** Creates a type without properties. The answer is a `TypeChangeResult`. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ types: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const kind = parseTypeKind((await params).types);
  const settings = parseEntityType(await request.json().catch(() => null));
  if (!kind || !settings) return new NextResponse(null, { status: 400 });
  return answerWith(() => createEntityType(kind, settings));
}
