import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { createPropertyType } from "@/lib/masterdata/changeTypes";
import { parsePropertyType } from "@/lib/masterdata/parseTypeSettings";

/** Creates a property type. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const settings = parsePropertyType(await request.json().catch(() => null));
  if (!settings) return new NextResponse(null, { status: 400 });
  return answerWith(() => createPropertyType(settings));
}
