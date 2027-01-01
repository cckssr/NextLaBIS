import { NextResponse, type NextRequest } from "next/server";

import {
  endBrowserSession,
  startBrowserSession,
} from "@/lib/auth/browserSessions";
import { SESSION_COOKIE } from "@/lib/auth/sessionCookie";
import type { Credentials } from "@/lib/auth/sessionRequests";
import { logger } from "@/lib/logging/logger";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { UnsupportedServerError } from "@/lib/openbis/OpenbisError";
import { login } from "@/lib/openbis/session";

/** An answer without content. */
const answer = (status: number) => new NextResponse(null, { status });

function isCredentials(value: unknown): value is Credentials {
  if (typeof value !== "object" || value === null) return false;
  const { userId, password } = value as Partial<Record<string, unknown>>;
  return typeof userId === "string" && typeof password === "string";
}

/** Whether the browser uses https, also behind a proxy that ends it. */
function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  return (forwarded ?? request.nextUrl.protocol).startsWith("https");
}

/**
 * Signs the browser in. 401 for a wrong password, 501 if NextLaBIS does not
 * support the openBIS version, 502 if openBIS fails.
 */
export async function POST(request: NextRequest) {
  const server = getOpenbisServer();
  if (!server) return answer(404);
  // Forms of other websites cannot send this type.
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return answer(415);
  const body: unknown = await request.json().catch(() => null);
  if (!isCredentials(body)) return answer(400);

  try {
    const token = await login(server, body.userId, body.password);
    if (token === null) return answer(401);
    const id = await startBrowserSession(server, token);
    const response = answer(204);
    // Without an expiry date: the browser drops it when it is closed.
    response.cookies.set(SESSION_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps(request),
      path: "/",
    });
    return response;
  } catch (error) {
    logger.error("Login failed", error);
    return answer(error instanceof UnsupportedServerError ? 501 : 502);
  }
}

/** Signs the browser out, also if openBIS does not answer. */
export async function DELETE(request: NextRequest) {
  const server = getOpenbisServer();
  const id = request.cookies.get(SESSION_COOKIE)?.value;
  if (server && id) {
    await endBrowserSession(server, id).catch((error) =>
      // The openBIS session then ends by itself after a time without use.
      logger.warn("openBIS logout failed", error),
    );
  }
  const response = answer(204);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
