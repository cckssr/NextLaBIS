/**
 * Minimal JSON-RPC 2.0 client for the openBIS V3 application server (AS).
 *
 * Every call can be written to `captures/<package>/<case>.json` (request, response, duration).
 * Captures are masked: the session token, the password, `*key*` / `*password*` / `*secret*`
 * entries in server property strings and anything that looks like an openBIS session token
 * are replaced by placeholders before the file is written.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const SPIKE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const AS_PATH = "/openbis/openbis/rmi-application-server-v3.json";

/**
 * Server under test, from the process environment: OPENBIS_TARGET=7.1 (default) or 20.10.
 * 7.1 reads OPENBIS_URL/USER/PASS from .env and writes to captures/; 20.10 reads
 * OPENBIS_2010_URL/USER/PASS and writes to captures-2010/, so the 7.1 captures are never overwritten.
 */
export type Target = "7.1" | "20.10";
export const TARGET: Target = (() => {
  const v = process.env.OPENBIS_TARGET ?? "7.1";
  if (v !== "7.1" && v !== "20.10") throw new Error(`OPENBIS_TARGET must be 7.1 or 20.10, got ${v}`);
  return v;
})();
export const CAPTURES_DIR = TARGET === "20.10" ? "captures-2010" : "captures";
/** DSS base URL through the tunnel (7.1: container port 8081 forwarded to 8081; 20.10: 18081). */
export const DSS_URL = process.env.OPENBIS_DSS_URL ?? (TARGET === "20.10" ? "http://localhost:18081" : "http://localhost:8081");
export const DSS_PATH = "/datastore_server/rmi-data-store-server-v3.json";
const ENV_PREFIX = TARGET === "20.10" ? "OPENBIS_2010_" : "OPENBIS_";

export interface Env {
  url: string;
  user: string;
  pass: string;
  /** Every *_PASS value of .env, masked in captures. */
  secrets: string[];
}

/** Reads `.env` of the spike folder without exporting anything to the process environment. */
export function loadEnv(): Env {
  const raw = readFileSync(join(SPIKE_ROOT, ".env"), "utf8");
  const vars = new Map<string, string>();
  for (const line of raw.split("\n")) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) vars.set(m[1], m[2].replace(/^["']|["']$/g, ""));
  }
  const get = (k: string): string => {
    const v = vars.get(k);
    if (!v) throw new Error(`Missing ${k} in .env`);
    return v;
  };
  const secrets = [...vars.entries()].filter(([k, v]) => k.endsWith("_PASS") && v).map(([, v]) => v);
  return { url: get(`${ENV_PREFIX}URL`), user: get(`${ENV_PREFIX}USER`), pass: get(`${ENV_PREFIX}PASS`), secrets };
}

export function readEnvVar(key: string): string | undefined {
  const raw = readFileSync(join(SPIKE_ROOT, ".env"), "utf8");
  const m = new RegExp(`^${key}=(.*)$`, "m").exec(raw);
  return m?.[1].trim() || undefined;
}

export interface RpcError {
  code?: number;
  message: string;
  data?: unknown;
}

export class OpenBisRpcError extends Error {
  constructor(
    readonly method: string,
    readonly rpcError: RpcError,
  ) {
    super(`${method}: ${rpcError.message}`);
  }
}

export interface CaptureTarget {
  pkg: string;
  name: string;
}

const PAT_PATTERN = /\$pat-[\w.@-]+/g;
const TOKEN_PATTERN = /\b[\w.@-]+-[0-9]{12,}x[0-9A-F]{16,}\b/g;
const SECRET_PROPERTY_PATTERN = /([\w.-]*(?:key|password|secret)[\w.-]*=)(?!\*\*\*\*\*)[^\\\n"]+/gi;

export class RpcClient {
  /** Further values to mask in every capture of every client (e.g. personal access token hashes). */
  static readonly extraSecrets = new Set<string>();
  /** Further values to mask, each with its own placeholder (e.g. the transaction interactive session key). */
  static readonly namedSecrets = new Map<string, string>();
  private token: string | null = null;
  private seq = 0;
  /** Size in characters and duration of the last response (for cost measurements). */
  lastResponse = { chars: 0, durationMs: 0, ttfbMs: 0 };

  constructor(
    private readonly env: Env,
    private readonly path: string = AS_PATH,
  ) {}

  get sessionToken(): string {
    if (!this.token) throw new Error("Not logged in");
    return this.token;
  }

  mask(text: string): string {
    let out = text;
    if (this.token) out = out.split(this.token).join("<SESSION_TOKEN>");
    for (const secret of [this.env.pass, ...this.env.secrets]) if (secret) out = out.split(secret).join("<PASSWORD>");
    for (const secret of RpcClient.extraSecrets) out = out.split(secret).join("<PAT>");
    for (const [secret, placeholder] of RpcClient.namedSecrets) if (secret) out = out.split(secret).join(placeholder);
    out = out.replace(PAT_PATTERN, "<PAT>");
    out = out.replace(TOKEN_PATTERN, "<SESSION_TOKEN>");
    out = out.replace(SECRET_PROPERTY_PATTERN, "$1<MASKED>");
    return out;
  }

  /** Raw call: returns result or throws OpenBisRpcError. Optionally writes a capture. */
  async raw<T = unknown>(method: string, params: unknown[], capture?: CaptureTarget): Promise<T> {
    const body = { jsonrpc: "2.0", id: String(++this.seq), method, params: withObjectIds(params) };
    const started = Date.now();
    const res = await fetch(this.env.url + this.path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const ttfbMs = Date.now() - started;
    const text = await res.text();
    const durationMs = Date.now() - started;
    this.lastResponse = { chars: text.length, durationMs, ttfbMs };
    let json: { result?: T; error?: RpcError };
    try {
      json = JSON.parse(text) as { result?: T; error?: RpcError };
    } catch {
      json = { error: { message: `HTTP ${res.status}: non-JSON response`, data: text.slice(0, 2000) } };
    }
    if (capture) this.writeCapture(capture, { endpoint: this.path, httpStatus: res.status, durationMs, request: body, response: json });
    if (json.error) throw new OpenBisRpcError(method, json.error);
    return json.result as T;
  }

  /** Call with the session token prepended to params. */
  call<T = unknown>(method: string, params: unknown[] = [], capture?: CaptureTarget): Promise<T> {
    return this.raw<T>(method, [this.sessionToken, ...params], capture);
  }

  async login(capture?: CaptureTarget, user: string = this.env.user, pass: string = this.env.pass): Promise<void> {
    const token = await this.raw<string | null>("login", [user, pass], capture);
    if (!token) throw new Error("login returned null (wrong user or password)");
    this.token = token;
  }

  /** Uses an existing token (e.g. a personal access token hash) instead of logging in. */
  useToken(token: string | null): void {
    this.token = token;
  }

  async logout(): Promise<void> {
    if (!this.token) return;
    await this.raw("logout", [this.token]);
    this.token = null;
  }

  writeCapture(target: CaptureTarget, payload: unknown): void {
    const file = join(SPIKE_ROOT, CAPTURES_DIR, target.pkg, `${target.name}.json`);
    mkdirSync(dirname(file), { recursive: true });
    // Long strings (length tests) are shortened so captures stay reviewable.
    const shorten = (_key: string, v: unknown) => (typeof v === "string" && v.length > 5000 ? `${v.slice(0, 40)}…<${v.length} chars>` : v);
    writeFileSync(file, this.mask(JSON.stringify(payload, shorten, 2)) + "\n");
  }
}

/**
 * The server reads requests with Jackson object identity and rejects typed DTOs without "@id"
 * ("Failed to read method parameter"). Like util/Json.js in the JS facade, give every object that
 * has "@type" a request-unique "@id".
 */
export function withObjectIds<T>(value: T): T {
  let next = 0;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      if ("@type" in o) out["@id"] = next++;
      for (const [k, x] of Object.entries(o)) if (k !== "@id") out[k] = walk(x);
      return out;
    }
    return v;
  };
  return walk(value) as T;
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
