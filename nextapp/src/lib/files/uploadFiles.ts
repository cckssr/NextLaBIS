/** Sends files from the browser to NextLaBIS, in parts. */
import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { entityHref } from "@/lib/utils/entityHref";
import { totalSize, type UploadItem } from "./uploadItems";
import {
  entityPartHref,
  PART_SIZE,
  type FilePart,
  type UploadOwner,
} from "./uploadParams";

/** So many files are sent at once. */
const FILES_AT_ONCE = 3;

/** Waiting times before a part is sent again. */
const RETRY_DELAYS_MS = [1_000, 4_000];

export interface UploadProgress {
  /** Bytes that have arrived. */
  sent: number;
  total: number;
  /** Files that are complete. */
  files: number;
}

export interface UploadOptions {
  /** Stops the upload. */
  signal?: AbortSignal;
  onProgress?: (progress: UploadProgress) => void;
}

/** Why an upload stopped, in words for the user. */
export class UploadError extends Error {}

const CANCELLED = "The upload was cancelled.";

/** Statuses that stay the same when asked again. */
function toFinalError(status: number, path: string): UploadError | null {
  switch (status) {
    case 401:
      return new UploadError(SESSION_ENDED);
    case 403:
      return new UploadError(
        "openBIS does not let you add files here. They may be frozen.",
      );
    case 409:
      return new UploadError(`There is a file with the name ${path} already.`);
    case 413:
      return new UploadError(
        "A web server between you and NextLaBIS refuses requests of this size. Ask your administrator to allow 8 MiB.",
      );
    default:
      return status >= 400 && status < 500
        ? new UploadError(`openBIS did not accept ${path}.`)
        : null;
  }
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

/** Sends a request about a file, again if the connection or a server fails. */
async function send(
  path: string,
  href: string,
  request: RequestInit,
  signal?: AbortSignal,
): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw new UploadError(CANCELLED);
    const response = await fetch(href, { ...request, signal }).catch(
      () => null,
    );
    if (response?.ok) return;
    if (signal?.aborted) throw new UploadError(CANCELLED);
    const error = response && toFinalError(response.status, path);
    if (error) throw error;
    if (attempt === RETRY_DELAYS_MS.length)
      throw new UploadError(
        `${path} could not be uploaded. Check the connection, and that the file is still there, then try again.`,
      );
    await wait(RETRY_DELAYS_MS[attempt], signal);
  }
}

interface UploadJob<Id> {
  /** Address for a part of a file. */
  hrefOf: (id: Id, part: FilePart) => string;
  /** Before the first part of a file. */
  start: (item: UploadItem) => Id;
  /** After the last part. */
  finish?: (id: Id, item: UploadItem, signal: AbortSignal) => Promise<void>;
  /** The file will not be finished. */
  discard?: (id: Id) => void;
}

/**
 * Sends files, several at once; the parts of one file one after the other,
 * because AFS loses some otherwise. The first failure stops all.
 *
 * @throws UploadError
 */
async function uploadAll<Id>(
  items: readonly UploadItem[],
  { hrefOf, start, finish, discard }: UploadJob<Id>,
  { signal, onProgress }: UploadOptions,
): Promise<void> {
  const progress = { sent: 0, total: totalSize(items), files: 0 };
  const report = () => onProgress?.({ ...progress });
  const failure = new AbortController();
  const stop = signal
    ? AbortSignal.any([signal, failure.signal])
    : failure.signal;

  async function uploadOne(item: UploadItem) {
    const { path, file } = item;
    const id = start(item);
    try {
      let offset = 0;
      // An empty file needs a part, too.
      do {
        const data = file.slice(offset, offset + PART_SIZE);
        await send(
          path,
          hrefOf(id, { path, offset, size: file.size }),
          {
            method: "PUT",
            headers: { "Content-Type": "application/octet-stream" },
            body: data,
          },
          stop,
        );
        offset += data.size;
        progress.sent += data.size;
        report();
      } while (offset < file.size);
      await finish?.(id, item, stop);
    } catch (error) {
      discard?.(id);
      throw error;
    }
    progress.files++;
    report();
  }

  report();
  const queue = [...items];
  let firstError: unknown;
  await Promise.all(
    Array.from({ length: FILES_AT_ONCE }, async () => {
      for (;;) {
        const item = stop.aborted ? undefined : queue.shift();
        if (!item) return;
        try {
          await uploadOne(item);
        } catch (error) {
          firstError ??= error;
          failure.abort();
        }
      }
    }),
  );
  if (firstError) throw firstError;
  if (signal?.aborted) throw new UploadError(CANCELLED);
}

/**
 * Sends the files of a new dataset.
 *
 * @throws UploadError
 */
export const uploadDatasetFiles = (
  items: readonly UploadItem[],
  hrefOf: (part: FilePart) => string,
  options: UploadOptions,
): Promise<void> =>
  uploadAll(
    items,
    { start: () => null, hrefOf: (_, part) => hrefOf(part) },
    options,
  );

export type UploadResult = { ok: true } | { ok: false; error: string };

export interface EntityUploadOptions extends UploadOptions {
  /** A file is now there, whatever happens to the others. */
  onFileDone?: (path: string) => void;
}

/** Adds files to an object or a collection. */
export type UploadEntityFiles = (
  owner: UploadOwner,
  items: readonly UploadItem[],
  options: EntityUploadOptions,
) => Promise<UploadResult>;

/** A UUID; `crypto.randomUUID` needs https. */
function newUploadId(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** Adds files to an object or a collection, each as soon as it is complete. */
export const uploadEntityFiles: UploadEntityFiles = async (
  owner,
  items,
  { onFileDone, ...options },
) => {
  const requestAbout = (
    method: "POST" | "DELETE",
    upload: string,
    file: Partial<FilePart> = {},
  ): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      owner: entityHref(owner.kind, owner.permId),
      upload,
      ...file,
    }),
  });
  try {
    await uploadAll(
      items,
      {
        start: newUploadId,
        hrefOf: (id, part) => entityPartHref(owner, id, part),
        finish: async (id, { path, file }, signal) => {
          const request = requestAbout("POST", id, { path, size: file.size });
          await send(path, "/api/files", request, signal);
          onFileDone?.(path);
        },
        discard: (id) =>
          // Nobody sees what stays behind if this fails.
          void fetch("/api/files", {
            ...requestAbout("DELETE", id),
            keepalive: true,
          }).catch(() => {}),
      },
      options,
    );
    return { ok: true };
  } catch (error) {
    if (!(error instanceof UploadError)) throw error;
    return { ok: false, error: error.message };
  }
};
