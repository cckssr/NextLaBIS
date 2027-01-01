import { isInternalPath } from "@/lib/files/fileTree";
import type { FileContent } from "@/lib/files/model";
import type { OpenbisFile, OpenbisPermId } from "@/lib/model/OpenBISModel";
import { withoutSessionToken } from "./classifyError";
import { OpenbisError, type OpenbisErrorCategory } from "./OpenbisError";
import { openTransfer, readText, type TransferRequest } from "./openTransfer";
import type { OpenbisSession } from "./rpc";

// AFS, the file server of openBIS 7, has files directly on objects and
// collections. It has an API of its own, not JSON-RPC.

const LIST_TIMEOUT_MS = 30_000;

/** Texts of AFS 7.1; its error codes are too coarse to tell these apart. */
const PATTERNS: [OpenbisErrorCategory, RegExp][] = [
  ["session", /^Session .* doesn't exist$/],
  ["permission", /^Session .* don't have rights /],
  ["permission", /^Unknown error of type UserFailureException.*Access denied/s],
  ["conflict", /^Path given to: \w+ - In store: /s],
  ["notFound", /^Unknown error of type NoSuchFileException/],
  ["notFound", /^Path given to: \w+ - Not in store: /s],
  ["validation", /^Path .* contains invalid characters$/s],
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
  // These texts have the path on the disk of the server.
  if (category === "notFound")
    return new OpenbisError(category, "AFS has no such file");
  if (category === "validation")
    return new OpenbisError(category, "AFS does not accept this name");
  return category === "conflict"
    ? new OpenbisError(category, "AFS has such a file already")
    : new OpenbisError(category, withoutSessionToken(text));
}

/** AFS does not read `+` as a space. */
const encode = (params: Record<string, string>) =>
  new URLSearchParams(params).toString().replaceAll("+", "%20");

/** Data of a file, or the parameters of a method that changes something. */
interface AfsRequest {
  method: TransferRequest["method"];
  body: Uint8Array<ArrayBuffer> | Record<string, string>;
}

/** Calls a method of AFS, by default with a GET. */
export async function callAfs(
  session: OpenbisSession,
  route: "api" | "download",
  params: Record<string, string>,
  signal?: AbortSignal,
  request?: AfsRequest,
): Promise<Response> {
  const token = { sessionToken: session.token };
  const isData = request?.body instanceof Uint8Array;
  const response = await openTransfer(
    session,
    request && !isData
      ? `/afs-server/${route}`
      : `/afs-server/${route}?${encode({ ...params, ...token })}`,
    signal,
    request && {
      method: request.method,
      body:
        request.body instanceof Uint8Array
          ? request.body
          : encode({ ...request.body, ...token }),
    },
  );
  if (!response.ok) throw await toError(response);
  return response;
}

/** Folders of AFS itself, and files that are not complete (`uploadAfsFile.ts`). */
const isHidden = ({ path }: OpenbisFile) =>
  isInternalPath(path) || /^\/\.[0-9a-f-]{36}\.part$/.test(path);

/**
 * Loads the files and folders stored directly on an object or a collection, in
 * any order.
 */
export async function fetchAfsFiles(
  session: OpenbisSession,
  ownerPermId: OpenbisPermId | string,
): Promise<OpenbisFile[]> {
  const files = await fetchAfsFolder(session, ownerPermId, "/", true);
  return files.filter((file) => !isHidden(file));
}

/** Loads the files and folders in a folder; none if it does not exist. */
export async function fetchAfsFolder(
  session: OpenbisSession,
  ownerPermId: OpenbisPermId | string,
  folder: string,
  recursively = false,
): Promise<OpenbisFile[]> {
  let text: string;
  try {
    const response = await callAfs(
      session,
      "api",
      {
        method: "list",
        owner: ownerPermId,
        source: folder,
        recursively: String(recursively),
      },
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
    });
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

/** Opens the small JPEG that AFS makes of an image. */
export async function openAfsPreview(
  session: OpenbisSession,
  ownerPermId: string,
  path: string,
  signal?: AbortSignal,
): Promise<FileContent> {
  const response = await callAfs(
    session,
    "api",
    { method: "preview", owner: ownerPermId, source: path },
    signal,
  );
  const image = await response.blob();
  // Its answer for a file that it cannot read, or that is too large.
  if (image.size === 0)
    throw new OpenbisError("notFound", "AFS has no preview of this file");
  return image.stream();
}
