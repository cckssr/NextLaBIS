import { NextResponse } from "next/server";

/**
 * Reads the ids of deletions from a request.
 *
 * @returns The answer for the browser if the request is not valid
 */
export async function readDeletionIds(
  request: Request,
): Promise<string[] | NextResponse> {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const body: unknown = await request.json().catch(() => null);
  const isValid =
    Array.isArray(body) &&
    body.length > 0 &&
    body.every((id) => typeof id === "string" && /^\d+$/.test(id));
  return isValid ? body : new NextResponse(null, { status: 400 });
}
