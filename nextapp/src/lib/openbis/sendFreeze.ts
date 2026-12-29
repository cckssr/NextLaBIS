import {
  ONLY_FILES,
  type FreezeFlag,
  type FreezeScope,
} from "@/lib/entities/freezeState";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { sendUpdate } from "./entityRequests";
import { getServerCapabilities } from "./getServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import type { OpenbisSession } from "./rpc";

const FIELDS: Record<FreezeFlag, string> = {
  frozenForProjects: "freezeForProjects",
  frozenForCollections: "freezeForExperiments",
  frozenForObjects: "freezeForSamples",
  frozenForDatasets: "freezeForDataSets",
  frozenForParents: "freezeForParents",
  frozenForChildren: "freezeForChildren",
  frozenForContainers: "freezeForContainers",
  frozenForComponents: "freezeForComponents",
};

/**
 * Freezes an entity. openBIS has no way back. `freeze` is always sent, because
 * openBIS ignores the other fields on an entity that is not frozen. It locks
 * the files as well. Files can be locked alone only on openBIS 7; 20.10 ignores
 * that field without an error, so it is not sent there.
 */
export async function sendFreeze(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
  scope: FreezeScope,
): Promise<void> {
  if (scope === ONLY_FILES) {
    const { afs } = await getServerCapabilities(session);
    if (!afs)
      throw new OpenbisError(
        "validation",
        "Only openBIS 7 can freeze files without their entity.",
      );
    return sendUpdate(session, kind, permId, { immutableData: true });
  }
  return sendUpdate(session, kind, permId, {
    freeze: true,
    ...Object.fromEntries(scope.map((flag) => [FIELDS[flag], true])),
  });
}
