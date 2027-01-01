import { connection, NextResponse } from "next/server";

import { logger } from "@/lib/logging/logger";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { UnsupportedServerError } from "@/lib/openbis/OpenbisError";

/**
 * Whether NextLaBIS reaches openBIS; 503 if not. Needs no login. Not part of
 * `/api/health`: whoever restarts NextLaBIS when that one fails would sign out
 * all users each time openBIS restarts.
 */
export async function GET() {
  await connection();
  const server = getOpenbisServer();
  if (!server) return NextResponse.json({ status: "mock data" });
  try {
    await getServerCapabilities(server);
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    // The log says why, e.g. a certificate; the answer is public.
    logger.error("openBIS health check failed", error);
    const status =
      error instanceof UnsupportedServerError ? "unsupported" : "unreachable";
    return NextResponse.json({ status }, { status: 503 });
  }
}
