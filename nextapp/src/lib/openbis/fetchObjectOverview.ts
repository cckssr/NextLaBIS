import type { ObjectOverview } from "@/lib/objects/model";
import type { SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { NAMED_TYPE, PROPERTIES } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toAssignments,
  toDatasetRow,
  toObject,
  toObjectRow,
  toProperties,
  toReferenceObjects,
} from "./toModel";

const PERSON = dto("person.fetchoptions.PersonFetchOptions");
const COLLECTION = dto("experiment.fetchoptions.ExperimentFetchOptions");

/** An object as lists show it. */
const OBJECT_ROW = dto("sample.fetchoptions.SampleFetchOptions", {
  type: NAMED_TYPE.OBJECT,
  properties: PROPERTIES,
  experiment: COLLECTION,
});

/** A dataset as lists show it. */
const DATASET_ROW = dto("dataset.fetchoptions.DataSetFetchOptions", {
  type: NAMED_TYPE.DATASET,
  properties: PROPERTIES,
  sample: dto("sample.fetchoptions.SampleFetchOptions"),
  experiment: COLLECTION,
});

const OBJECT_TYPE = dto("sample.fetchoptions.SampleTypeFetchOptions", {
  propertyAssignments: dto(
    "property.fetchoptions.PropertyAssignmentFetchOptions",
    {
      propertyType: dto("property.fetchoptions.PropertyTypeFetchOptions", {
        vocabulary: dto("vocabulary.fetchoptions.VocabularyFetchOptions", {
          terms: dto("vocabulary.fetchoptions.VocabularyTermFetchOptions"),
        }),
        sampleType: dto("sample.fetchoptions.SampleTypeFetchOptions"),
      }),
      plugin: dto("plugin.fetchoptions.PluginFetchOptions"),
    },
  ),
});

const OBJECT_OVERVIEW = dto("sample.fetchoptions.SampleFetchOptions", {
  type: OBJECT_TYPE,
  properties: PROPERTIES,
  sampleProperties: OBJECT_ROW,
  space: dto("space.fetchoptions.SpaceFetchOptions"),
  project: dto("project.fetchoptions.ProjectFetchOptions"),
  experiment: COLLECTION,
  parents: OBJECT_ROW,
  children: OBJECT_ROW,
  container: OBJECT_ROW,
  components: OBJECT_ROW,
  dataSets: DATASET_ROW,
  tags: dto("tag.fetchoptions.TagFetchOptions"),
  registrator: PERSON,
  modifier: PERSON,
});

/**
 * What openBIS knows of the page of an object. Its files are on another
 * server, and editing is a matter of the app.
 */
export type OpenbisObjectOverview = Omit<
  ObjectOverview,
  "files" | "draftKey" | "canEdit"
>;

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
  return {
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
