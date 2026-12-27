import type { DatasetOverview } from "@/lib/datasets/model";
import type { DataSetDto, Ref } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PAGE_TYPE, PERSON, PROPERTIES, ROW, TAG } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toAssignments,
  toDataset,
  toDatasetRow,
  toProperties,
  toReferenceObjects,
} from "./toModel";

const DATASET_OVERVIEW = dto("dataset.fetchoptions.DataSetFetchOptions", {
  type: PAGE_TYPE.DATASET,
  properties: PROPERTIES,
  sampleProperties: ROW.OBJECT,
  sample: dto("sample.fetchoptions.SampleFetchOptions"),
  experiment: dto("experiment.fetchoptions.ExperimentFetchOptions"),
  parents: ROW.DATASET,
  children: ROW.DATASET,
  containers: ROW.DATASET,
  components: ROW.DATASET,
  dataStore: dto("datastore.fetchoptions.DataStoreFetchOptions"),
  tags: TAG,
  registrator: PERSON,
  modifier: PERSON,
});

/**
 * What openBIS knows of the page of a dataset. Its files are on another
 * server, and editing is up to the app.
 */
export type OpenbisDatasetOverview = Omit<
  DatasetOverview,
  "files" | "draftKey" | "canEdit"
>;

/**
 * Loads what the page of a dataset shows.
 *
 * @returns `null` if the dataset does not exist or the user may not see it
 */
export async function fetchDatasetOverview(
  session: OpenbisSession,
  permId: string,
): Promise<OpenbisDatasetOverview | null> {
  const result = await callOpenbis<Record<string, DataSetDto>>(
    session,
    "getDataSets",
    [[dto("dataset.id.DataSetPermId", { permId })], DATASET_OVERVIEW],
  );
  const [dataset] = Object.values(result);
  if (!dataset) return null;

  const reader = createDtoReader(result);
  const rows = (refs: Ref<DataSetDto>[] | null) =>
    (refs ?? []).map((ref) => toDatasetRow(reader, ref));
  return {
    dataset: {
      ...toDataset(reader, dataset),
      properties: toProperties(reader, dataset),
    },
    assignments: toAssignments(reader, dataset.type),
    referenceObjects: toReferenceObjects(reader, dataset),
    parents: rows(dataset.parents),
    children: rows(dataset.children),
    containers: rows(dataset.containers),
    components: rows(dataset.components),
  };
}
