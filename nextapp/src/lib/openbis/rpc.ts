import { classifyError, type RpcErrorDto } from "./classifyError";
import { OpenbisError } from "./OpenbisError";
import { parseJson } from "./parseJson";

/** V3 API of the application server, which knows all but the files. */
const API_PATH = "/openbis/openbis/rmi-application-server-v3.json";

/** V3 API of the data store server, which has the files of datasets. */
const DATA_STORE_API_PATH = "/datastore_server/rmi-data-store-server-v3.json";

/** openBIS answers a page in well under a second; writes took up to 3 s. */
const TIMEOUT_MS = 30_000;

/** Where to call openBIS. */
export interface OpenbisServer {
  /**
   * Without a path, e.g. `https://openbis.example.org`. The web server at this
   * address also leads to the data store and to AFS.
   */
  baseUrl: string;
}

/** A server together with the session of a user. */
export interface OpenbisSession extends OpenbisServer {
  /** Never leaves the NextLaBIS server (decision 18). */
  token: string;
}

/** A DTO of a request: its type below `as.dto.`, and its fields. */
export const dto = (type: string, fields: Record<string, unknown> = {}) => ({
  "@type": `as.dto.${type}`,
  ...fields,
});

/** A DTO of the data store server: its type below `dss.dto.`, and its fields. */
export const dataStoreDto = (
  type: string,
  fields: Record<string, unknown> = {},
) => ({ "@type": `dss.dto.${type}`, ...fields });

/** The address of a path on the server. */
export const toServerUrl = ({ baseUrl }: OpenbisServer, path: string) =>
  baseUrl.replace(/\/+$/, "") + path;

/** Every DTO of a request needs its own `@id`, or openBIS cannot read it. */
function withIds(params: readonly unknown[]): unknown[] {
  let nextId = 1;
  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(visit);
    if (typeof value !== "object" || value === null) return value;
    const id = "@type" in value ? { "@id": nextId++ } : {};
    const fields = Object.entries(value).map(([key, v]) => [key, visit(v)]);
    return { ...id, ...Object.fromEntries(fields) };
  };
  return params.map(visit);
}

/**
 * Calls a method of the openBIS V3 API that needs no session.
 *
 * @returns The raw result; read its DTOs with `createDtoReader`
 * @throws OpenbisError for every failure, also when openBIS does not answer
 */
export function callPublic<T>(
  server: OpenbisServer,
  method: string,
  params: readonly unknown[] = [],
): Promise<T> {
  return callJsonRpc(toServerUrl(server, API_PATH), method, params);
}

async function callJsonRpc<T>(
  url: string,
  method: string,
  params: readonly unknown[],
  timeoutMs = TIMEOUT_MS,
): Promise<T> {
  let answer: { result?: T; error?: RpcErrorDto | null };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "1",
        method,
        params: withIds(params),
      }),
      // Every user sees different data.
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Errors of the API come with status 200. Another status is from the web
    // server, e.g. 503 while openBIS starts.
    if (!response.ok) throw new Error(`HTTP status ${response.status}`);
    answer = parseJson(await response.text()) as typeof answer;
  } catch (cause) {
    throw new OpenbisError("server", `openBIS did not answer ${method}`, {
      cause,
    });
  }
  if (answer.error) throw classifyError(answer.error);
  return answer.result as T;
}

/** Calls a method of the openBIS V3 API as the user of the session. */
export function callOpenbis<T>(
  session: OpenbisSession,
  method: string,
  params: readonly unknown[] = [],
): Promise<T> {
  return callPublic(session, method, [session.token, ...params]);
}

/** Calls a method of the data store server as the user of the session. */
export function callDataStore<T>(
  session: OpenbisSession,
  method: string,
  params: readonly unknown[] = [],
  timeoutMs?: number,
): Promise<T> {
  return callJsonRpc(
    toServerUrl(session, DATA_STORE_API_PATH),
    method,
    [session.token, ...params],
    timeoutMs,
  );
}
