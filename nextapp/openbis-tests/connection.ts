import { existsSync } from "node:fs";

import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { callPublic, type OpenbisSession } from "@/lib/openbis/rpc";

// The first file that sets a variable wins, and the shell before both.
for (const file of [".env.local", ".env"])
  if (existsSync(file)) process.loadEnvFile(file);

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value)
    throw new Error(`Set ${name} in nextapp/.env.local, see openbis.md`);
  return value;
}

export const server = { baseUrl: required("OPENBIS_URL") };
export const userId = required("OPENBIS_TEST_USER");
export const password = required("OPENBIS_TEST_PASSWORD");

/** Opens a session of its own; end it with `logout`. */
export async function connect(): Promise<OpenbisSession> {
  try {
    const token = await callPublic<string | null>(server, "login", [
      userId,
      password,
    ]);
    if (token) return { ...server, token };
  } catch (error) {
    throw new Error(`${server.baseUrl}: ${reasonOf(error)}`, { cause: error });
  }
  throw new Error(`${server.baseUrl} does not accept the user or password`);
}

/** `fetch` hides why a connection failed, e.g. a certificate, in its cause. */
function reasonOf(error: unknown): string {
  let reason = error;
  while (reason instanceof Error && reason.cause) reason = reason.cause;
  const { message, code } = reason as { message?: string; code?: string };
  return message || code || String(error);
}

/** The category of the error a call ends with. */
export async function categoryOf(call: Promise<unknown>): Promise<string> {
  try {
    await call;
  } catch (error) {
    if (error instanceof OpenbisError) return error.category;
    throw error;
  }
  return "no error";
}
