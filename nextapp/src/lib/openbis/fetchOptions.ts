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
