/** Changes to the files that are directly on an object or a collection. */
import { isRecord } from "@/lib/entities/requestBody";
import { isInternalPath, isWithin } from "./fileTree";
import { isUploadPath, type UploadOwner } from "./uploadParams";

/** What to do with a file or a folder; paths as in `OpenbisFile`. */
export type FileChange =
  | { type: "createFolder"; path: string }
  /** Also gives it another name. */
  | { type: "move"; path: string; to: string }
  | { type: "trash"; path: string }
  /** @property path Where it is in the trash */
  | { type: "restore"; path: string; to: string };

export type FileChangeResult =
  /** @property trashPath Where it is now, after `trash` */
  { ok: true; trashPath?: string } | { ok: false; error: string };

export type ChangeFiles = (
  owner: UploadOwner,
  change: FileChange,
) => Promise<FileChangeResult>;

/** Folder of AFS for deleted files; they keep their path in it. */
export const TRASH_FOLDER = "/.afs.trash";

const isPath = (value: unknown): value is string =>
  typeof value === "string" &&
  value.startsWith("/") &&
  isUploadPath(value.slice(1));

const isOwnPath = (value: unknown): value is string =>
  isPath(value) && !isInternalPath(value);

/**
 * Whether a file or folder can go there. openBIS 7.1 accepts a folder that
 * moves into itself, and then refuses every access to the files of the entity,
 * even after a restart.
 */
export const isPossibleMove = (path: string, to: string) =>
  to !== path && !isWithin(to, path);

/** `null` if something is missing or not allowed. */
export function parseFileChange(value: unknown): FileChange | null {
  if (!isRecord(value)) return null;
  const { type, path, to } = value;
  switch (type) {
    case "createFolder":
    case "trash":
      return isOwnPath(path) ? { type, path } : null;
    case "move":
      return isOwnPath(path) && isOwnPath(to) && isPossibleMove(path, to)
        ? { type, path, to }
        : null;
    case "restore":
      return isPath(path) && isWithin(path, TRASH_FOLDER) && isOwnPath(to)
        ? { type, path, to }
        : null;
    default:
      return null;
  }
}
