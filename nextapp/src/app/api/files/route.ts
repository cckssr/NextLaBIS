import { NextResponse, type NextRequest } from "next/server";

import { answerOrStatus } from "@/lib/auth/answerWith";
import { parseFileParams } from "@/lib/files/fileParams";
import { getFileContent } from "@/lib/files/getFileContent";
import { toAttachment } from "@/lib/files/toAttachment";

/** Downloads one file of an object, collection, or dataset. */
export async function GET(request: NextRequest) {
  const file = parseFileParams(request.nextUrl.searchParams);
  if (!file) return new NextResponse(null, { status: 400 });
  return answerOrStatus(async () => {
    const content = await getFileContent(file, request.signal);
    return new NextResponse(content, {
      headers: {
        // Never opened in the browser: a file can be HTML with a script, which
        // would then run as part of NextLaBIS.
        "Content-Type": "application/octet-stream",
        "Content-Disposition": toAttachment(file.path),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  });
}
