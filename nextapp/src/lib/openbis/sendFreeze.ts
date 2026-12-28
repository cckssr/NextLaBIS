import type { FreezeFlag } from "@/lib/entities/freezeState";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { sendUpdate } from "./entityRequests";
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
 * openBIS ignores the other fields on an entity that is not frozen.
 */
export function sendFreeze(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
  flags: readonly FreezeFlag[],
): Promise<void> {
  return sendUpdate(session, kind, permId, {
    freeze: true,
    ...Object.fromEntries(flags.map((flag) => [FIELDS[flag], true])),
  });
}
