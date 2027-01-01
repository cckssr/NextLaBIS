import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";

import { ERROR_CODE_HEADER } from "@/lib/logging/errorCode";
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
 * stays in the log of the server, because it can contain internal details. The
 * browser gets a code that leads to this entry.
 */
export async function answerOrStatus(
  answer: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await answer();
  } catch (error) {
    // Next.js also throws for redirects and the like.
    unstable_rethrow(error);
    const category = error instanceof OpenbisError ? error.category : null;
    if (category === "session")
      return new NextResponse(null, { status: STATUS.session });

    const digest = crypto.randomUUID().slice(0, 8);
    logger.error(
      "API request failed",
      // The field that also has the codes of Next.js.
      Object.assign(error instanceof Error ? error : new Error(String(error)), {
        digest,
      }),
    );
    return new NextResponse(null, {
      status: category ? STATUS[category] : 500,
      headers: { [ERROR_CODE_HEADER]: digest },
    });
  }
}
