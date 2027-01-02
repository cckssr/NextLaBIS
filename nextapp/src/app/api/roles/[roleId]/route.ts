import { NextResponse, type NextRequest } from "next/server";

import { parseNewRole } from "@/lib/access/access";
import { assignRole, removeRole } from "@/lib/access/changeAccess";
import { answerWith } from "@/lib/auth/answerWith";

interface Context {
  params: Promise<{ roleId: string }>;
}

/** Ids in openBIS are numbers, in the mock data texts. */
const isRoleId = (id: string) => /^[\w-]+$/.test(id);

/** Replaces a role by another one. The answer is a `TypeChangeResult`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new NextResponse(null, { status: 415 });
  const { roleId } = await params;
  const role = parseNewRole(await request.json().catch(() => null));
  if (!role || !isRoleId(roleId))
    return new NextResponse(null, { status: 400 });
  return answerWith(() => assignRole(role, roleId));
}

/** Takes a role away. The answer is a `TypeChangeResult`. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const { roleId } = await params;
  if (!isRoleId(roleId)) return new NextResponse(null, { status: 400 });
  return answerWith(() => removeRole(roleId));
}
