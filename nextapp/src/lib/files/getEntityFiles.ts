import { runAsUser } from "@/lib/auth/getSession";
import { logger } from "@/lib/logging/logger";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { fetchAfsFiles } from "@/lib/openbis/afsFiles";
import { fetchDatasetFiles } from "@/lib/openbis/datasetFiles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import { getEntityFilesMock } from "./mockProvider";
import type { EntityFiles, FileOwner } from "./model";

/**
 * Fetch the files of an object, collection, or dataset, by path. They are not
 * part of its overview: they come from other servers, and links to the page
 * load the overview in advance.
 * Without an openBIS server it returns mock data.
 *
 * @param owner The entity, as its overview has it
 * @returns The files, or why they could not be loaded: the page is useful
 *   without them
 */
export async function getEntityFiles(owner: FileOwner): Promise<EntityFiles> {
  if (!getOpenbisServer()) return getEntityFilesMock(owner);
  try {
    const files = await runAsUser((session) => fetchFiles(session, owner));
    if (!files) return { files };
    return {
      files: files
        .filter(({ directory }) => !directory)
        .sort((a, b) => compare(a.path, b.path)),
      folders: files
        .filter(({ directory }) => directory)
        .map(({ path }) => path),
    };
  } catch (error) {
    if (!(error instanceof OpenbisError)) throw error;
    logger.error("Files could not be loaded", error);
    return {
      files: [],
      filesError:
        "The file server of openBIS did not send them. Reload the page to try again.",
    };
  }
}

/** `frame_2` comes before `frame_10`. */
const { compare } = new Intl.Collator("en", { numeric: true });

async function fetchFiles(
  session: OpenbisSession,
  owner: FileOwner,
): Promise<OpenbisFile[] | null> {
  if (owner.kind === "DATASET")
    // openBIS answers for the other kinds with an error.
    return owner.datasetKind === "PHYSICAL"
      ? fetchDatasetFiles(session, owner.permId)
      : null;
  const { afs } = await getServerCapabilities(session);
  return afs ? fetchAfsFiles(session, owner.permId) : null;
}
