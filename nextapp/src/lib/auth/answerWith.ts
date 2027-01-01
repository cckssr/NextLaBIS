import { NextResponse } from "next/server";

import { logger } from "@/lib/logging/logger";
import {
  OpenbisError,
  type OpenbisErrorCategory,
} from "@/lib/openbis/OpenbisError";

const STATUS: Record<OpenbisErrorCategory, number> = {
  validation: 400,
  session: 401,
  permission: 403,
  notFound: 404,
  conflict: 409,
  server: 502,
};

/** The answer of an API route as JSON, or the status of an error. */
export const answerWith = (
  load: () => Promise<unknown>,
): Promise<NextResponse> =>
  answerOrStatus(async () =>
    NextResponse.json(await load(), {
      // Every user sees different data.
      headers: { "Cache-Control": "no-store" },
    }),
  );

/**
 * What `answer` returns, or the status of its error. The text of an error
 * stays in the log of the server, because it can contain internal details.
 */
export async function answerOrStatus(
  answer: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await answer();
  } catch (error) {
    if (!(error instanceof OpenbisError)) throw error;
    if (error.category !== "session") logger.error("API request failed", error);
    return new NextResponse(null, { status: STATUS[error.category] });
  }
}
