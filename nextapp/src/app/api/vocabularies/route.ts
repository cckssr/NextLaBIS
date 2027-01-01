import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { createVocabulary } from "@/lib/masterdata/changeTypes";
import { parseNewVocabulary } from "@/lib/masterdata/vocabulary";

/** Creates a vocabulary with its terms, if there are some. The answer is a `TypeChangeResult`. */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const vocabulary = parseNewVocabulary(await request.json().catch(() => null));
  if (!vocabulary) return new NextResponse(null, { status: 400 });
  return answerWith(() =>
    createVocabulary(vocabulary.settings, vocabulary.terms),
  );
}
