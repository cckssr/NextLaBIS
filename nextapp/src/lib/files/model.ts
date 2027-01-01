import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisFile,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";

/** Files on the page of an entity. */
export interface EntityFiles {
  /**
   * Files of the entity itself, without folders. `null` if it cannot have
   * any: objects and collections on a server without `ServerCapabilities.afs`,
   * and datasets of the kinds `CONTAINER` and `LINK`.
   */
  files: OpenbisFile[] | null;
  /** Paths of its folders, which can be empty; only for `files` from AFS. */
  folders?: string[];
  /** Why the files could not be loaded; `files` is then empty. */
  filesError?: string;
}

/** An entity that can have files. */
export type FileOwner =
  | Pick<OpenbisObject, "kind" | "permId">
  | Pick<OpenbisCollection, "kind" | "permId">
  | Pick<OpenbisDataset, "kind" | "permId" | "datasetKind">;

/** The kinds of `FileOwner`. */
export const FILE_OWNER_KINDS = ["OBJECT", "COLLECTION", "DATASET"] as const;
export type FileOwnerKind = (typeof FILE_OWNER_KINDS)[number];

/** Which file it is. */
export interface FileId {
  ownerKind: FileOwnerKind;
  ownerPermId: string;
  /** Full path within the owner, see `OpenbisFile`. */
  path: string;
}

/** What is in a file, as it arrives; `null` if it is empty. */
export type FileContent = ReadableStream<Uint8Array> | null;

/** The page with all files of an entity. */
export interface FilesPageData extends Pick<
  EntityFiles,
  "folders" | "filesError"
> {
  kind: FileOwnerKind;
  permId: string;
  code: string;
  /** `null` if it has none. */
  name: string | null;
  files: OpenbisFile[];
  /** Whether the user may rename, move, and delete them. */
  canOrganise: boolean;
  /** Whether the user may add files and folders. */
  canUpload: boolean;
}
