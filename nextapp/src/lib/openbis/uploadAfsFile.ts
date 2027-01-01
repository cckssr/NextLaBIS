import type { UploadedFile } from "@/lib/files/uploadParams";
import { callAfs, fetchAfsFolder } from "./afsFiles";
import { OpenbisError } from "./OpenbisError";
import type { OpenbisSession } from "./rpc";

// A file arrives under a temporary name and is then moved to its place. So
// nobody sees half a file, and none that exists is overwritten: writing into
// one would leave the rest of a longer file behind.

/** Hidden in the list of files, see `fetchAfsFiles`. */
const temporaryPath = (uploadId: string) => `/.${uploadId}.part`;

/** The binary form in which AFS takes one piece of a file. */
function encodeChunk(
  owner: string,
  source: string,
  offset: number,
  data: Uint8Array,
): Uint8Array<ArrayBuffer> {
  const int = (value: number) => {
    const bytes = Buffer.alloc(4);
    bytes.writeInt32BE(value);
    return bytes;
  };
  const text = (value: string) => {
    const bytes = Buffer.from(value);
    return [int(bytes.length), bytes];
  };
  const position = Buffer.alloc(8);
  position.writeBigInt64BE(BigInt(offset));
  return Buffer.concat([
    int(1), // Number of chunks.
    ...text(owner),
    ...text(source),
    position,
    int(data.length), // Limit, which only reading needs.
    int(data.length),
    data,
  ]);
}

/**
 * Stores a part of a new file of an object or a collection. The parts of one
 * file have to arrive one after the other: AFS loses some that overlap in time.
 */
export async function writeAfsPart(
  session: OpenbisSession,
  ownerPermId: string,
  uploadId: string,
  offset: number,
  data: Uint8Array,
): Promise<void> {
  await callAfs(session, "api", { method: "write" }, undefined, {
    method: "POST",
    body: encodeChunk(ownerPermId, temporaryPath(uploadId), offset, data),
  });
}

/** Removes what has arrived of a file, if there is anything. */
export async function discardAfsUpload(
  session: OpenbisSession,
  ownerPermId: string,
  uploadId: string,
): Promise<void> {
  try {
    await callAfs(session, "api", {}, undefined, {
      method: "DELETE",
      body: {
        method: "delete",
        owner: ownerPermId,
        source: temporaryPath(uploadId),
        // For good: the trash of AFS is a folder among the files.
        trash: "false",
      },
    });
  } catch (error) {
    if (!(error instanceof OpenbisError && error.category === "notFound"))
      throw error;
  }
}

/**
 * Moves a complete file to its place. Asking again after it worked is fine.
 *
 * @throws OpenbisError `conflict` if something has the name already
 */
export async function finishAfsUpload(
  session: OpenbisSession,
  ownerPermId: string,
  uploadId: string,
  { path, size }: UploadedFile,
): Promise<void> {
  const target = `/${path}`;
  const folder = target.slice(0, target.lastIndexOf("/")) || "/";
  const source = temporaryPath(uploadId);
  const sizeOf = async (inFolder: string, file: string) =>
    (await fetchAfsFolder(session, ownerPermId, inFolder)).find(
      (entry) => entry.path === file && !entry.directory,
    )?.size;

  const arrived = await sizeOf("/", source);
  if (arrived !== undefined) {
    if (arrived !== size)
      throw new OpenbisError("server", "AFS: the uploaded file is incomplete");
    await callAfs(session, "api", {}, undefined, {
      method: "POST",
      body: {
        method: "move",
        sourceOwner: ownerPermId,
        source,
        targetOwner: ownerPermId,
        target,
      },
    });
  }
  // AFS says that it worked even if a folder of the path is a file.
  if ((await sizeOf(folder, target)) !== size)
    throw arrived === undefined
      ? new OpenbisError("notFound", "AFS has no such upload")
      : new OpenbisError("conflict", "AFS did not move the file");
}
