/** How the browser names a part of an uploaded file, and how the routes read it. */
import { entityHref, parseEntityHref } from "@/lib/utils/entityHref";

/**
 * Size of a part. Parts show progress, can be repeated, and stay below the
 * limits of openBIS 7 (10 MiB) and of web servers.
 */
export const PART_SIZE = 8 * 1024 * 1024;

/** An entity that new files can be added to. */
export interface UploadOwner {
  kind: "OBJECT" | "COLLECTION";
  permId: string;
}

/** Which part of which file. */
export interface FilePart {
  /** Path of the file without a slash at the start. */
  path: string;
  offset: number;
  /** Of the whole file. */
  size: number;
}

/** A file whose parts have all arrived. */
export type UploadedFile = Pick<FilePart, "path" | "size">;

export const isUploadId = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);

/** Whether a path stays in its folder and has no names a server misreads. */
export const isUploadPath = (path: unknown): path is string =>
  typeof path === "string" &&
  !/[\u0000-\u001f\u007f\\]/.test(path) &&
  path.split("/").every((name) => !["", ".", ".."].includes(name));

export const isFileSize = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

const toParams = ({ path, offset, size }: FilePart) => ({
  path,
  offset: String(offset),
  size: String(size),
});

/** Address for a part of a file of a new dataset. */
export const datasetPartHref = (uploadId: string, part: FilePart) =>
  `/api/uploads/${uploadId}?${new URLSearchParams(toParams(part))}`;

/** Address for a part of a file of an object or a collection. */
export const entityPartHref = (
  { kind, permId }: UploadOwner,
  uploadId: string,
  part: FilePart,
) =>
  `/api/files?${new URLSearchParams({ owner: entityHref(kind, permId), upload: uploadId, ...toParams(part) })}`;

/** `null` if something is missing or invalid. */
export function parseFilePart(params: URLSearchParams): FilePart | null {
  const path = params.get("path");
  const [offset, size] = ["offset", "size"].map((name) => {
    const text = params.get(name) ?? "";
    return /^\d+$/.test(text) ? Number(text) : NaN;
  });
  return isUploadPath(path) &&
    isFileSize(offset) &&
    isFileSize(size) &&
    offset <= size
    ? { path, offset, size }
    : null;
}

/** The entity of an address, as the path of its page. */
export function parseUploadOwner(href: unknown): UploadOwner | null {
  const owner = typeof href === "string" ? parseEntityHref(href) : null;
  return owner?.kind === "OBJECT" || owner?.kind === "COLLECTION"
    ? { kind: owner.kind, permId: owner.id }
    : null;
}
