import type { FileContent } from "@/lib/files/model";
import type { OpenbisFile, OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { DataSetFileDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { OpenbisError } from "./OpenbisError";
import { openTransfer, readText } from "./openTransfer";
import { callDataStore, dataStoreDto, type OpenbisSession } from "./rpc";
import { filesOfDataset } from "./searchCriteria";

/**
 * Loads the files of a dataset of the kind `PHYSICAL`, without folders, in any
 * order. The data store has no dates, and cannot limit the number of files.
 */
export async function fetchDatasetFiles(
  session: OpenbisSession,
  permId: OpenbisPermId | string,
): Promise<OpenbisFile[]> {
  const result = await callDataStore<SearchResultDto<DataSetFileDto>>(
    session,
    "searchFiles",
    [
      filesOfDataset(permId),
      dataStoreDto("datasetfile.fetchoptions.DataSetFileFetchOptions"),
    ],
  );
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => reader.read(ref))
    .filter(({ directory }) => !directory)
    .map(({ path, fileLength }) => ({
      ownerPermId: permId as OpenbisPermId,
      path: `/${path}`,
      name: path.split("/").at(-1) ?? path,
      directory: false,
      size: fileLength,
    }));
}

/** `fetch` would leave the dataset for `..`, and reach other pages of openBIS. */
const isSafe = (segment: string) => !["", ".", ".."].includes(segment);

/** Opens a file of a dataset. */
export async function openDatasetFile(
  session: OpenbisSession,
  permId: string,
  path: string,
  signal?: AbortSignal,
): Promise<FileContent> {
  const segments = [permId, ...path.split("/").slice(1)];
  if (!segments.every(isSafe))
    throw new OpenbisError("notFound", "The dataset has no such file");
  const response = await openTransfer(
    session,
    `/datastore_server/${segments.map(encodeURIComponent).join("/")}?${new URLSearchParams({ sessionID: session.token })}`,
    signal,
  );
  if (!response.ok)
    throw new OpenbisError(
      "server",
      `Data store: HTTP status ${response.status}`,
    );
  // Only a file has this header. Errors and folders are pages with status 200.
  if (!response.headers.has("Content-Disposition"))
    throw toError(await readText(response));
  return response.body;
}

function toError(page: string): OpenbisError {
  if (page.includes("Download session expired"))
    return new OpenbisError("session", "The data store ended the session");
  if (/does not exist|Unknown data set|is not accessible/.test(page))
    return new OpenbisError("notFound", "The dataset has no such file");
  return new OpenbisError("server", "The data store did not send the file");
}
