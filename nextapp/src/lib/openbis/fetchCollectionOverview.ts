import type { CollectionOverview } from "@/lib/collections/model";
import { firstPageOf } from "@/lib/entities/entityList";
import type { ExperimentDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchDatasetList, fetchObjectList } from "./fetchEntityList";
import { PAGE_TYPE, PERSON, PROPERTIES, ROW, TAG } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toAssignments,
  toCollection,
  toProperties,
  toReferenceObjects,
} from "./toModel";

const COLLECTION_OVERVIEW = dto(
  "experiment.fetchoptions.ExperimentFetchOptions",
  {
    type: PAGE_TYPE.COLLECTION,
    properties: PROPERTIES,
    sampleProperties: ROW.OBJECT,
    project: dto("project.fetchoptions.ProjectFetchOptions"),
    tags: TAG,
    registrator: PERSON,
    modifier: PERSON,
  },
);

/** What openBIS knows of the page of a collection; editing is up to the app. */
export type OpenbisCollectionOverview = Omit<
  CollectionOverview,
  "draftKey" | "canEdit" | "canCreate" | "canCreateDataset" | "canUploadFiles"
>;

/**
 * Loads what the page of a collection shows.
 *
 * @returns `null` if the collection does not exist or the user may not see it
 */
export async function fetchCollectionOverview(
  session: OpenbisSession,
  permId: string,
): Promise<OpenbisCollectionOverview | null> {
  const place = { kind: "COLLECTION", id: permId } as const;
  const [result, objects, datasets] = await Promise.all([
    callOpenbis<Record<string, ExperimentDto>>(session, "getExperiments", [
      [dto("experiment.id.ExperimentPermId", { permId })],
      COLLECTION_OVERVIEW,
    ]),
    fetchObjectList(session, firstPageOf({ kind: "OBJECT", place })),
    fetchDatasetList(session, firstPageOf({ kind: "DATASET", place })),
  ]);
  const [collection] = Object.values(result);
  if (!collection) return null;

  const reader = createDtoReader(result);
  return {
    collection: {
      ...toCollection(reader, collection),
      properties: toProperties(reader, collection),
    },
    assignments: toAssignments(reader, collection.type),
    referenceObjects: toReferenceObjects(reader, collection),
    objects,
    datasets,
  };
}
