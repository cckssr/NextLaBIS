/**
 * The address of the page with all files of an entity: it names the open folder
 * and the file whose details are shown. Matches
 * `src/app/(app)/(entities)/<kind>/[id]/files/[[...path]]`.
 */
import { entityHref } from "@/lib/utils/entityHref";
import { isWithin, TOP_FOLDER } from "./fileTree";
import type { FileOwnerKind } from "./model";

const FILE_PARAM = "file";

/**
 * @param folder The open folder
 * @param file Full path of a file in it, at any depth
 */
export function filesHref(
  kind: FileOwnerKind,
  permId: string,
  folder: string = TOP_FOLDER,
  file?: string | null,
): string {
  const path = folder.split("/").map(encodeURIComponent).join("/");
  const query =
    file && isWithin(file, folder)
      ? `?${new URLSearchParams({ [FILE_PARAM]: file.slice(folder.length + 1) })}`
      : "";
  return `${entityHref(kind, permId)}/files${path}${query}`;
}

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** Reads what `filesHref` has written. */
export function parseFilesHref(
  pathname: string,
  params: Pick<URLSearchParams, "get">,
): { folder: string; file: string | null } {
  // "", kind, permId, "files", and the folders
  const names = pathname.split("/").slice(4).filter(Boolean).map(decode);
  const folder = names.map((name) => `/${name}`).join("");
  const file = params.get(FILE_PARAM);
  return { folder, file: file ? `${folder}/${file}` : null };
}
