import type { Instrumentation } from "next";

import { logger } from "@/lib/logging/logger";

/** Next.js calls this once when the server starts. */
export async function register() {
  // The import keeps process.exit out of the code for the Edge Runtime.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { checkSettings } = await import("@/lib/config/checkSettings");
  checkSettings();
}

/**
 * Next.js calls this for every error on the server that no code handled: in
 * pages, layouts, API routes, and server functions.
 */
export const onRequestError: Instrumentation.onRequestError = (
  error,
  request,
  context,
) => {
  // The development server already shows these errors, with their code.
  if (process.env.NODE_ENV === "development") return;
  logger.error("Request failed", error, {
    method: request.method,
    // Without the query, which can contain what the user searched for.
    path: request.path.split("?")[0],
    route: context.routePath,
    type: context.routeType,
  });
};
