import { NextResponse, type NextRequest } from "next/server";

import { answerWith } from "@/lib/auth/answerWith";
import { addComment } from "@/lib/comments/addComment";
import { normalizeCommentText } from "@/lib/comments/commentLog";
import { ENTITIES_ROUTE } from "@/lib/entities/entityRequests";
import { parseEntityHref } from "@/lib/utils/entityHref";

/**
 * Adds a comment to a collection, an object, or a dataset. The answer is an
 * `AddCommentResult`, also if openBIS refused it.
 */
export async function POST(request: NextRequest) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const page = parseEntityHref(
    request.nextUrl.pathname.slice(ENTITIES_ROUTE.length),
  );
  const body: unknown = await request.json().catch(() => null);
  const text =
    typeof body === "object" && body !== null && "text" in body && body.text;
  if (
    !page ||
    page.kind === "SPACE" ||
    page.kind === "PROJECT" ||
    typeof text !== "string" ||
    normalizeCommentText(text) === ""
  )
    return new NextResponse(null, { status: 400 });
  const { kind, id } = page;
  return answerWith(() => addComment(kind, id, text));
}
