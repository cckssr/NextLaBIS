import { NextResponse, type NextRequest } from "next/server";

import { answerOrStatus } from "@/lib/auth/answerWith";
import { parseFileParams } from "@/lib/files/fileParams";
import { getFilePreview } from "@/lib/files/getFilePreview";

/** Shows an image among the files of an object, collection, or dataset. */
export async function GET(request: NextRequest) {
  const file = parseFileParams(request.nextUrl.searchParams);
  if (!file) return new NextResponse(null, { status: 400 });
  return answerOrStatus(async () => {
    const { content, type } = await getFilePreview(file, request.signal);
    return new NextResponse(content, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        // An SVG can contain a script, which would run if it is opened itself.
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "Cache-Control": "no-store",
      },
    });
  });
}
