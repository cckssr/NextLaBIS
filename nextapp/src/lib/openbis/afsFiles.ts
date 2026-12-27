import type { FileContent } from "@/lib/files/model";
import type { OpenbisFile, OpenbisPermId } from "@/lib/model/OpenBISModel";
import { withoutSessionToken } from "./classifyError";
import { OpenbisError, type OpenbisErrorCategory } from "./OpenbisError";
import { openTransfer, readText } from "./openTransfer";
import type { OpenbisSession } from "./rpc";

// AFS, the file server of openBIS 7, has files directly on objects and
// collections. It has an API of its own, not JSON-RPC.

const LIST_TIMEOUT_MS = 30_000;

/** Texts of AFS 7.1; its error codes are too coarse to tell these apart. */
const PATTERNS: [OpenbisErrorCategory, RegExp][] = [
  ["session", /^Session .* doesn't exist$/],
  ["permission", /^Session .* don't have rights /],
  ["notFound", /^Unknown error of type NoSuchFileException/],
  ["notFound", /^'.*' is not a file\.$/s],
];

/** An error is one text, or its type and details. */
interface AfsErrorDto {
  error?: string | [string, { message?: string }] | null;
}

async function toError(response: Response): Promise<OpenbisError> {
  const { error }: AfsErrorDto = await response.json().catch(() => ({}));
  const text = typeof error === "string" ? error : error?.[1]?.message;
  if (!text)
    return new OpenbisError("server", `AFS: HTTP status ${response.status}`);
  const [category] = PATTERNS.find(([, pattern]) => pattern.test(text)) ?? [
    "server" as const,
  ];
  // The text for a missing file has its path on the disk of the server.
  return category === "notFound"
    ? new OpenbisError(category, "AFS has no such file")
    : new OpenbisError(category, withoutSessionToken(text));
}

async function callAfs(
  session: OpenbisSession,
  route: "api" | "download",
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<Response> {
  const query = new URLSearchParams({ ...params, sessionToken: session.token });
  const response = await openTransfer(
    session,
    // AFS does not read `+` as a space.
    `/afs-server/${route}?${query.toString().replaceAll("+", "%20")}`,
    signal,
  );
  if (!response.ok) throw await toError(response);
  return response;
}

/**
 * Loads the files stored directly on an object or a collection, without
 * folders, in any order.
 */
export async function fetchAfsFiles(
  session: OpenbisSession,
  ownerPermId: OpenbisPermId | string,
): Promise<OpenbisFile[]> {
  let text: string;
  try {
    const response = await callAfs(
      session,
      "api",
      { method: "list", owner: ownerPermId, source: "/", recursively: "true" },
      AbortSignal.timeout(LIST_TIMEOUT_MS),
    );
    text = await readText(response);
  } catch (error) {
    // The folder of the owner is created with its first file.
    if (error instanceof OpenbisError && error.category === "notFound")
      return [];
    throw error;
  }
  // One line per file, with tabs between its fields. AFS allows neither tabs
  // nor line breaks in names.
  return text
    .split("\n")
    .filter(Boolean)
    .map((line): OpenbisFile => {
      const [, path, name, directory, size, modified] = line.split("\t");
      return {
        ownerPermId: ownerPermId as OpenbisPermId,
        path,
        name,
        directory: directory === "true",
        size: size ? Number(size) : undefined,
        lastModified: modified ? new Date(Number(modified)) : undefined,
      };
    })
    .filter(({ directory }) => !directory);
}

/** Opens a file stored directly on an object or a collection. */
export async function openAfsFile(
  session: OpenbisSession,
  ownerPermId: string,
  path: string,
  signal?: AbortSignal,
): Promise<FileContent> {
  const response = await callAfs(
    session,
    "download",
    { method: "plain", owner: ownerPermId, source: path },
    signal,
  );
  return response.body;
}
