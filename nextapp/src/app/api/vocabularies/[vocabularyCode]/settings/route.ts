import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { changeVocabulary } from "@/lib/masterdata/changeTypes";
import { parseVocabulary } from "@/lib/masterdata/vocabulary";

/**
 * Changes what a vocabulary has besides its terms. The answer is a
 * `TypeChangeResult`.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ vocabularyCode: string }> },
) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const code = (await params).vocabularyCode;
  const settings = parseVocabulary(await request.json().catch(() => null));
  if (!settings) return new NextResponse(null, { status: 400 });
  return answerWith(() => changeVocabulary({ ...settings, code }));
}
