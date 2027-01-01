import type { ObjectOverview } from "@/lib/objects/model";
import type { SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PAGE_TYPE, PERSON, PROPERTIES, ROW, TAG } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toAssignments,
  toDatasetRow,
  toObject,
  toObjectRow,
  toProperties,
  toReferenceObjects,
} from "./toModel";

const OBJECT_OVERVIEW = dto("sample.fetchoptions.SampleFetchOptions", {
  type: PAGE_TYPE.OBJECT,
  properties: PROPERTIES,
  sampleProperties: ROW.OBJECT,
  space: dto("space.fetchoptions.SpaceFetchOptions"),
  project: dto("project.fetchoptions.ProjectFetchOptions"),
  experiment: dto("experiment.fetchoptions.ExperimentFetchOptions"),
  parents: ROW.OBJECT,
  children: ROW.OBJECT,
  container: ROW.OBJECT,
  components: ROW.OBJECT,
  dataSets: ROW.DATASET,
  tags: TAG,
  registrator: PERSON,
  modifier: PERSON,
});

/** What openBIS knows of the page of an object; editing is up to the app. */
export type OpenbisObjectOverview = Omit<
  ObjectOverview,
  "draftKey" | "canEdit" | "canCreate" | "canCreateDataset" | "canUploadFiles"
> & {
  /** Neither the object nor its collection is frozen for datasets. */
  acceptsDatasets: boolean;
};

/**
 * Loads what the page of an object shows.
 *
 * @returns `null` if the object does not exist or the user may not see it;
 *   openBIS does not tell which
 */
export async function fetchObjectOverview(
  session: OpenbisSession,
  permId: string,
): Promise<OpenbisObjectOverview | null> {
  const result = await callOpenbis<Record<string, SampleDto>>(
    session,
    "getSamples",
    [[dto("sample.id.SamplePermId", { permId })], OBJECT_OVERVIEW],
  );
  const [object] = Object.values(result);
  if (!object) return null;

  const reader = createDtoReader(result);
  const collection =
    object.experiment === null ? null : reader.read(object.experiment);
  return {
    acceptsDatasets:
      !object.frozenForDataSets && !collection?.frozenForDataSets,
    object: {
      ...toObject(reader, object),
      properties: toProperties(reader, object),
    },
    assignments: toAssignments(reader, object.type),
    referenceObjects: toReferenceObjects(reader, object),
    parents: (object.parents ?? []).map((ref) => toObjectRow(reader, ref)),
    children: (object.children ?? []).map((ref) => toObjectRow(reader, ref)),
    container:
      object.container === null ? null : toObjectRow(reader, object.container),
    components: (object.components ?? []).map((ref) =>
      toObjectRow(reader, ref),
    ),
    datasets: (object.dataSets ?? []).map((ref) => toDatasetRow(reader, ref)),
  };
}
