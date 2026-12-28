import { OpenbisError } from "./OpenbisError";
import { toServerUrl, type OpenbisServer } from "./rpc";

/** Until the first byte; how long the rest takes depends on the file. */
const START_TIMEOUT_MS = 30_000;

/**
 * Sends a GET request to one of the file servers.
 *
 * @param path With its parameters. It contains the session token, so it must
 *   not get into an error or a log
 * @param signal Stops the transfer, also after it has started
 * @throws OpenbisError if the server does not answer
 */
export async function openTransfer(
  server: OpenbisServer,
  path: string,
  signal?: AbortSignal,
): Promise<Response> {
  const start = new AbortController();
  const timeout = setTimeout(() => start.abort(), START_TIMEOUT_MS);
  try {
    return await fetch(toServerUrl(server, path), {
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, start.signal]) : start.signal,
    });
  } catch (cause) {
    throw new OpenbisError("server", "The file server did not answer", {
      cause,
    });
  } finally {
    clearTimeout(timeout);
  }
}

/** The text of an answer; the connection can break while it arrives. */
export async function readText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch (cause) {
    throw new OpenbisError("server", "The file server stopped answering", {
      cause,
    });
  }
}
