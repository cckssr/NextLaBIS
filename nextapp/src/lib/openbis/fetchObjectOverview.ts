import type { ObjectOverview } from "@/lib/objects/model";
import type { SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toAssignments,
  toDatasetRow,
  toObject,
  toObjectRow,
  toProperties,
  toReferenceObjects,
} from "./toModel";

const PROPERTIES = dto("property.fetchoptions.PropertyFetchOptions");
const PERSON = dto("person.fetchoptions.PersonFetchOptions");
const COLLECTION = dto("experiment.fetchoptions.ExperimentFetchOptions");

/** The assignments of a type as far as `getEntityName` needs them. */
const NAME_ASSIGNMENTS = dto(
  "property.fetchoptions.PropertyAssignmentFetchOptions",
  { propertyType: dto("property.fetchoptions.PropertyTypeFetchOptions") },
);

/** An object as lists show it. */
const OBJECT_ROW = dto("sample.fetchoptions.SampleFetchOptions", {
  type: dto("sample.fetchoptions.SampleTypeFetchOptions", {
    propertyAssignments: NAME_ASSIGNMENTS,
  }),
  properties: PROPERTIES,
  experiment: COLLECTION,
});

/** A dataset as lists show it. */
const DATASET_ROW = dto("dataset.fetchoptions.DataSetFetchOptions", {
  type: dto("dataset.fetchoptions.DataSetTypeFetchOptions", {
    propertyAssignments: NAME_ASSIGNMENTS,
  }),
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
 * Loads what the page of an object shows, except its files, which another
 * server has, and the key of the draft, which is no matter of openBIS.
 *
 * @returns `null` if the object does not exist or the user may not see it;
 *   openBIS does not tell which
 */
export async function fetchObjectOverview(
  session: OpenbisSession,
  permId: string,
): Promise<Omit<ObjectOverview, "files" | "draftKey"> | null> {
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
