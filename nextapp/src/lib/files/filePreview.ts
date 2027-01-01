/** Which files can be shown as an image, and where the image comes from. */
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { fileHref } from "./fileParams";
import type { FileId, FileOwnerKind } from "./model";

/** What browsers can show themselves. The type is never taken from a file. */
const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  svg: "image/svg+xml",
};

/** AFS makes a small JPEG of these itself, but of no `.tif` file. */
const AFS_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "bmp", "tiff"]);

/** AFS makes no preview of larger files, by default. */
const MAX_AFS_BYTES = 100_000_000;

/** The browser gets the whole file. */
const MAX_ORIGINAL_BYTES = 25_000_000;

const extensionOf = (path: string) =>
  /\.([^./]+)$/.exec(path)?.[1].toLowerCase() ?? "";

export type PreviewSource =
  | { from: "AFS"; type: "image/jpeg" }
  /** @property type Media type of the file */
  | { from: "FILE"; type: string };

/** `null` if the file cannot be shown. */
export function getPreviewSource(
  path: string,
  ownerKind: FileOwnerKind,
): PreviewSource | null {
  const extension = extensionOf(path);
  if (ownerKind !== "DATASET" && AFS_EXTENSIONS.has(extension))
    return { from: "AFS", type: "image/jpeg" };
  return Object.hasOwn(IMAGE_TYPES, extension)
    ? { from: "FILE", type: IMAGE_TYPES[extension] }
    : null;
}

/** Whether to offer a preview; files of unknown size can be too large. */
export function hasPreview(
  { path, size }: Pick<OpenbisFile, "path" | "size">,
  ownerKind: FileOwnerKind,
): boolean {
  const source = getPreviewSource(path, ownerKind);
  if (!source || !size) return false;
  return size <= (source.from === "AFS" ? MAX_AFS_BYTES : MAX_ORIGINAL_BYTES);
}

/** Address of the image of a file. */
export const previewHref = (file: FileId) =>
  fileHref(file).replace("/api/files", "/api/files/preview");
