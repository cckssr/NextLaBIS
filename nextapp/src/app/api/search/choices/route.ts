import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { getFilterChoices } from "@/lib/search/getFilterChoices";
import { CHOICE_SOURCES } from "@/lib/search/model";

/** What a filter offers: `of` names a `ChoiceSource`. */
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("of");
  const source = CHOICE_SOURCES.find((known) => known === name);
  if (!source) return new NextResponse(null, { status: 400 });
  return answerWith(() => getFilterChoices(source));
}
