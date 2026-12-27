import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { getNavigationPath } from "@/lib/navigation/getNavigationPath";
import { parsePageParams } from "@/lib/navigation/navigationParams";

/** Where the entity of a page is in the side navigation. */
export async function GET(request: NextRequest) {
  const pages = parsePageParams(request.nextUrl.searchParams);
  if (pages?.length !== 1) return new NextResponse(null, { status: 400 });
  return answerWith(() => getNavigationPath(pages[0]));
}
