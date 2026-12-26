import { classifyError, type RpcErrorDto } from "./classifyError";
import { OpenbisError } from "./OpenbisError";

/** Path of the V3 API of the application server. */
const API_PATH = "/openbis/openbis/rmi-application-server-v3.json";

/** openBIS answers a page in well under a second; writes took up to 3 s. */
const TIMEOUT_MS = 30_000;

/** Where to call openBIS. */
export interface OpenbisServer {
  /** Without a path, e.g. `https://openbis.example.org`. */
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
export async function callPublic<T>(
  { baseUrl }: OpenbisServer,
  method: string,
  params: readonly unknown[] = [],
): Promise<T> {
  let answer: { result?: T; error?: RpcErrorDto | null };
  try {
    const response = await fetch(baseUrl.replace(/\/+$/, "") + API_PATH, {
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
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Errors of the API come with status 200. Another status is from the web
    // server, e.g. 503 while openBIS starts.
    if (!response.ok) throw new Error(`HTTP status ${response.status}`);
    answer = await response.json();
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
