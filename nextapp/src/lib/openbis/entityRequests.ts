/** What the requests for one entity of each kind are called. */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { NAMED_TYPE, PROPERTIES } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

interface EntityRequests {
  /** Type of the DTO with the permId. */
  permId: string;
  get: string;
  /** What `get` returns: the values the user can edit, and what they are. */
  editedValues: unknown;
  update: string;
  /** Type of the DTO with the changes, and its field for the permId. */
  changes: [type: string, id: string];
  delete: string;
  /** Type of the DTO with the reason. */
  deletionOptions: string;
}

export const ENTITY_REQUESTS: Record<OpenbisEntityKind, EntityRequests> = {
  SPACE: {
    permId: "space.id.SpacePermId",
    get: "getSpaces",
    editedValues: dto("space.fetchoptions.SpaceFetchOptions"),
    update: "updateSpaces",
    changes: ["space.update.SpaceUpdate", "spaceId"],
    delete: "deleteSpaces",
    deletionOptions: "space.delete.SpaceDeletionOptions",
  },
  PROJECT: {
    permId: "project.id.ProjectPermId",
    get: "getProjects",
    editedValues: dto("project.fetchoptions.ProjectFetchOptions"),
    update: "updateProjects",
    changes: ["project.update.ProjectUpdate", "projectId"],
    delete: "deleteProjects",
    deletionOptions: "project.delete.ProjectDeletionOptions",
  },
  COLLECTION: {
    permId: "experiment.id.ExperimentPermId",
    get: "getExperiments",
    editedValues: dto("experiment.fetchoptions.ExperimentFetchOptions", {
      type: NAMED_TYPE.COLLECTION,
      properties: PROPERTIES,
    }),
    update: "updateExperiments",
    changes: ["experiment.update.ExperimentUpdate", "experimentId"],
    delete: "deleteExperiments",
    deletionOptions: "experiment.delete.ExperimentDeletionOptions",
  },
  OBJECT: {
    permId: "sample.id.SamplePermId",
    get: "getSamples",
    editedValues: dto("sample.fetchoptions.SampleFetchOptions", {
      type: NAMED_TYPE.OBJECT,
      properties: PROPERTIES,
    }),
    update: "updateSamples",
    changes: ["sample.update.SampleUpdate", "sampleId"],
    delete: "deleteSamples",
    deletionOptions: "sample.delete.SampleDeletionOptions",
  },
  DATASET: {
    permId: "dataset.id.DataSetPermId",
    get: "getDataSets",
    editedValues: dto("dataset.fetchoptions.DataSetFetchOptions", {
      type: NAMED_TYPE.DATASET,
      properties: PROPERTIES,
    }),
    update: "updateDataSets",
    changes: ["dataset.update.DataSetUpdate", "dataSetId"],
    delete: "deleteDataSets",
    deletionOptions: "dataset.delete.DataSetDeletionOptions",
  },
};

export const toPermId = (kind: OpenbisEntityKind, permId: string) =>
  dto(ENTITY_REQUESTS[kind].permId, { permId });

/**
 * Changes an entity with one request, which openBIS carries out as a whole or
 * not at all.
 *
 * Each request is the same for openBIS 7 and 20.10. A 20.10 server ignores
 * fields it does not know, so check both before adding one.
 *
 * @param fields Fields of the update DTO; openBIS leaves all others alone
 */
export async function sendUpdate(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const { update, changes } = ENTITY_REQUESTS[kind];
  const [type, id] = changes;
  await callOpenbis(session, update, [
    [dto(type, { [id]: toPermId(kind, permId), ...fields })],
  ]);
}
