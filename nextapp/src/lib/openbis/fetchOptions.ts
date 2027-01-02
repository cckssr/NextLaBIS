/** Fetch options that several requests share. */
import { dto } from "./rpc";

export const PROPERTIES = dto("property.fetchoptions.PropertyFetchOptions");

/** The assignments of a type as far as `getEntityName` needs them. */
const NAME_ASSIGNMENTS = {
  propertyAssignments: dto(
    "property.fetchoptions.PropertyAssignmentFetchOptions",
    { propertyType: dto("property.fetchoptions.PropertyTypeFetchOptions") },
  ),
};

/** The type of an entity that is shown with its name; needs `PROPERTIES`. */
export const NAMED_TYPE = {
  COLLECTION: dto(
    "experiment.fetchoptions.ExperimentTypeFetchOptions",
    NAME_ASSIGNMENTS,
  ),
  OBJECT: dto("sample.fetchoptions.SampleTypeFetchOptions", NAME_ASSIGNMENTS),
  DATASET: dto(
    "dataset.fetchoptions.DataSetTypeFetchOptions",
    NAME_ASSIGNMENTS,
  ),
};

export const PERSON = dto("person.fetchoptions.PersonFetchOptions");
export const TAG = dto("tag.fetchoptions.TagFetchOptions");

const LISTED_ASSIGNMENTS = {
  propertyAssignments: dto(
    "property.fetchoptions.PropertyAssignmentFetchOptions",
    {
      propertyType: dto("property.fetchoptions.PropertyTypeFetchOptions"),
      registrator: PERSON,
    },
  ),
};

/** Types as the lists of types show them. */
export const LISTED_TYPE = {
  COLLECTION: dto(
    "experiment.fetchoptions.ExperimentTypeFetchOptions",
    LISTED_ASSIGNMENTS,
  ),
  OBJECT: dto("sample.fetchoptions.SampleTypeFetchOptions", LISTED_ASSIGNMENTS),
  DATASET: dto(
    "dataset.fetchoptions.DataSetTypeFetchOptions",
    LISTED_ASSIGNMENTS,
  ),
};

/** Everything that `toPropertyType` reads. */
/** A property type without the terms of its vocabulary. */
export const LISTED_PROPERTY_TYPE = dto(
  "property.fetchoptions.PropertyTypeFetchOptions",
  { sampleType: dto("sample.fetchoptions.SampleTypeFetchOptions") },
);

export const PROPERTY_TYPE = dto(
  "property.fetchoptions.PropertyTypeFetchOptions",
  {
    vocabulary: dto("vocabulary.fetchoptions.VocabularyFetchOptions", {
      terms: dto("vocabulary.fetchoptions.VocabularyTermFetchOptions"),
    }),
    sampleType: dto("sample.fetchoptions.SampleTypeFetchOptions"),
  },
);

/** Everything about the properties of a type that `toAssignments` reads. */
const WHOLE_TYPE = {
  propertyAssignments: dto(
    "property.fetchoptions.PropertyAssignmentFetchOptions",
    {
      propertyType: PROPERTY_TYPE,
      plugin: dto("plugin.fetchoptions.PluginFetchOptions"),
      registrator: dto("person.fetchoptions.PersonFetchOptions"),
    },
  ),
  validationPlugin: dto("plugin.fetchoptions.PluginFetchOptions"),
};

/** The type of the entity a page shows, with all about its properties. */
export const PAGE_TYPE = {
  COLLECTION: dto(
    "experiment.fetchoptions.ExperimentTypeFetchOptions",
    WHOLE_TYPE,
  ),
  OBJECT: dto("sample.fetchoptions.SampleTypeFetchOptions", WHOLE_TYPE),
  DATASET: dto("dataset.fetchoptions.DataSetTypeFetchOptions", WHOLE_TYPE),
};

/** Entities as lists show them. */
export const ROW = {
  COLLECTION: dto("experiment.fetchoptions.ExperimentFetchOptions", {
    type: NAMED_TYPE.COLLECTION,
    properties: PROPERTIES,
  }),
  OBJECT: dto("sample.fetchoptions.SampleFetchOptions", {
    type: NAMED_TYPE.OBJECT,
    properties: PROPERTIES,
    experiment: dto("experiment.fetchoptions.ExperimentFetchOptions"),
  }),
  DATASET: dto("dataset.fetchoptions.DataSetFetchOptions", {
    type: NAMED_TYPE.DATASET,
    properties: PROPERTIES,
    sample: dto("sample.fetchoptions.SampleFetchOptions"),
    experiment: dto("experiment.fetchoptions.ExperimentFetchOptions"),
  }),
};

const SORT_OPTIONS = {
  space: "Space",
  project: "Project",
  experiment: "Experiment",
  sample: "Sample",
  dataset: "DataSet",
  event: "Event",
};

/**
 * Sorts a search by these fields: the first one decides, the others only for
 * equal values. openBIS ignores a field it does not know.
 */
export const sortBy = (
  kind: keyof typeof SORT_OPTIONS,
  ...fields: { field: string; descending?: boolean }[]
) =>
  dto(`${kind}.fetchoptions.${SORT_OPTIONS[kind]}SortOptions`, {
    sortings: fields.map(({ field, descending = false }) =>
      dto("common.fetchoptions.Sorting", {
        field,
        order: dto("common.fetchoptions.SortOrder", { asc: !descending }),
      }),
    ),
  });
