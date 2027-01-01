import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { deleteVocabulary } from "@/lib/masterdata/changeTypes";
import { saveTerms } from "@/lib/masterdata/saveTerms";
import { parseTermPatch } from "@/lib/masterdata/vocabulary";

interface Context {
  params: Promise<{ vocabularyCode: string }>;
}

/** Saves the terms and their order. The answer is a `TermPatchResult`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { vocabularyCode } = await params;
  const patch = parseTermPatch(await request.json().catch(() => null));
  if (!patch) return new NextResponse(null, { status: 400 });
  return answerWith(() => saveTerms(vocabularyCode, patch));
}

/** Deletes it for good. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { vocabularyCode } = await params;
  return answerWith(() => deleteVocabulary(vocabularyCode));
}
