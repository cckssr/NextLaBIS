import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { getNavigationEntities } from "@/lib/navigation/getNavigationEntities";
import { parsePageParams } from "@/lib/navigation/navigationParams";

/** The entities of the open tabs and of the pages opened last. */
export async function GET(request: NextRequest) {
  const pages = parsePageParams(request.nextUrl.searchParams);
  if (!pages) return new NextResponse(null, { status: 400 });
  return answerWith(() => getNavigationEntities(pages));
}
