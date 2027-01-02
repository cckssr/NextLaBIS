import { NextResponse, type NextRequest } from "next/server";

import { deleteUser, setUserActive } from "@/lib/access/changeAccess";
import { answerWith } from "@/lib/auth/answerWith";

interface Context {
  params: Promise<{ userId: string }>;
}

/** Lets a user sign in or not. The answer is a `TypeChangeResult`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { userId } = await params;
  const body: unknown = await request.json().catch(() => null);
  const isActive = (body as { isActive?: unknown } | null)?.isActive;
  if (typeof isActive !== "boolean")
    return new NextResponse(null, { status: 400 });
  return answerWith(() => setUserActive(userId, isActive));
}

/** Deletes a user who has created nothing. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { userId } = await params;
  return answerWith(() => deleteUser(userId));
}
