import { connection, NextResponse } from "next/server";

import { APP_VERSION } from "@/lib/config/version";

/** For monitoring: the server runs, and which version. Needs no login. */
export async function GET() {
  // Next.js would otherwise answer with a file from the build.
  await connection();
  return NextResponse.json({ status: "ok", version: APP_VERSION });
}
