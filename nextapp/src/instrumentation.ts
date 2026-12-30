import type { Instrumentation } from "next";

import { parseOperatorLinks } from "@/lib/config/parseOperatorLinks";
import { logger } from "@/lib/logging/logger";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/** Next.js calls this once when the server starts. */
export function register() {
  for (const variable of parseOperatorLinks(process.env).invalid)
    logger.error(`${variable} is not a valid address`);

  const server = getOpenbisServer();
  if (!server) {
    logger.info("Server started with mock data");
    return;
  }
  // Only the origin: an address can contain a password.
  const origin = URL.parse(server.baseUrl)?.origin;
  if (origin) logger.info("Server started with openBIS", { openbis: origin });
  else logger.error("OPENBIS_URL is not a valid address");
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
