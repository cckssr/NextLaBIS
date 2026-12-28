import type { CollectionOverview } from "@/lib/collections/model";
import type { ExperimentDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PAGE_TYPE, PERSON, PROPERTIES, ROW, TAG } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toAssignments,
  toCollection,
  toDatasetRow,
  toObjectRow,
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
    samples: ROW.OBJECT,
    dataSets: ROW.DATASET,
    tags: TAG,
    registrator: PERSON,
    modifier: PERSON,
  },
);

/**
 * What openBIS knows of the page of a collection. Its files are on another
 * server, and editing is up to the app.
 */
export type OpenbisCollectionOverview = Omit<
  CollectionOverview,
  "files" | "draftKey" | "canEdit" | "canCreate"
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
  const result = await callOpenbis<Record<string, ExperimentDto>>(
    session,
    "getExperiments",
    [[dto("experiment.id.ExperimentPermId", { permId })], COLLECTION_OVERVIEW],
  );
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
    objects: (collection.samples ?? []).map((ref) => toObjectRow(reader, ref)),
    // openBIS includes the datasets of the objects.
    datasets: (collection.dataSets ?? []).map((ref) =>
      toDatasetRow(reader, ref),
    ),
  };
}
