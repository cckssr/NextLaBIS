import { OpenbisError } from "./OpenbisError";
import { toServerUrl, type OpenbisServer } from "./rpc";

/** Until the first byte; how long the rest takes depends on the file. */
const START_TIMEOUT_MS = 30_000;

/** The same for a part of a file, which has to arrive first. */
const UPLOAD_TIMEOUT_MS = 120_000;

/** A request with data for a file server. */
export interface TransferRequest {
  method: "POST" | "DELETE";
  body: Uint8Array<ArrayBuffer> | string;
}

/**
 * Sends a request to one of the file servers; by default, a GET.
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
  request?: TransferRequest,
): Promise<Response> {
  const start = new AbortController();
  const timeout = setTimeout(
    () => start.abort(),
    request ? UPLOAD_TIMEOUT_MS : START_TIMEOUT_MS,
  );
  try {
    return await fetch(toServerUrl(server, path), {
      ...request,
      ...(request && {
        headers: { "Content-Type": "application/octet-stream" },
      }),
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
