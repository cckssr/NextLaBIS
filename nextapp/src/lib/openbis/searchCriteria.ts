/** Search criteria that several requests share. */
import { dataStoreDto, dto } from "./rpc";

/** Everything that matches all of the criteria; without any, everything. */
const search = (
  type: string,
  criteria: unknown[],
  operator: "AND" | "OR" = "AND",
) => dto(type, { criteria, operator });

const equals = (value: string) =>
  dto("common.search.StringEqualToValue", { value });

export const spaces = (...criteria: unknown[]) =>
  search("space.search.SpaceSearchCriteria", criteria);
export const projects = (...criteria: unknown[]) =>
  search("project.search.ProjectSearchCriteria", criteria);
export const collections = (...criteria: unknown[]) =>
  search("experiment.search.ExperimentSearchCriteria", criteria);
export const objects = (...criteria: unknown[]) =>
  search("sample.search.SampleSearchCriteria", criteria);
export const datasets = (...criteria: unknown[]) =>
  search("dataset.search.DataSetSearchCriteria", criteria);
/** `relation` names whose files are searched, so it differs from the others. */
export const filesOfDataset = (permId: string) =>
  dataStoreDto("datasetfile.search.DataSetFileSearchCriteria", {
    operator: "AND",
    criteria: [
      dto("dataset.search.DataSetSearchCriteria", {
        operator: "AND",
        relation: "DATASET",
        criteria: [withPermId(permId)],
      }),
    ],
  });

/** Those that match at least one of the criteria. */
export const anyProjects = (...criteria: unknown[]) =>
  search("project.search.ProjectSearchCriteria", criteria, "OR");
export const anyCollections = (...criteria: unknown[]) =>
  search("experiment.search.ExperimentSearchCriteria", criteria, "OR");
export const anyObjects = (...criteria: unknown[]) =>
  search("sample.search.SampleSearchCriteria", criteria, "OR");
export const anyDatasets = (...criteria: unknown[]) =>
  search("dataset.search.DataSetSearchCriteria", criteria, "OR");

const codeSearch = (fieldValue: unknown) =>
  dto("common.search.CodeSearchCriteria", {
    fieldName: "code",
    fieldType: "ATTRIBUTE",
    fieldValue,
  });

export const withCode = (code: string) => codeSearch(equals(code));

export const withPermId = (permId: string) =>
  dto("common.search.PermIdSearchCriteria", {
    fieldName: "perm_id",
    fieldType: "ATTRIBUTE",
    fieldValue: equals(permId),
  });

/**
 * A property with this value. No error if the server has no such property,
 * unlike the criteria for one data type.
 */
export const withProperty = (code: string, value: string) =>
  propertySearch(code, equals(value));

const propertySearch = (code: string, fieldValue: unknown) =>
  dto("common.search.StringPropertySearchCriteria", {
    fieldName: code,
    fieldType: "PROPERTY",
    fieldValue,
  });

/** openBIS reads `?` and `*` as wildcards. */
const escapeWildcards = (text: string) => text.replace(/[\\?*]/g, "\\$&");

/** In upper or lower case. */
const contains = (text: string) =>
  dto("common.search.StringContainsValue", { value: escapeWildcards(text) });

const startsWith = (value: string) =>
  dto("common.search.StringStartsWithValue", {
    value: escapeWildcards(value),
  });

/** Any property with this text, or with other forms of an English word. */
export const withAnyPropertyPart = (text: string) =>
  anyPropertySearch(contains(text));
export const withAnyPropertyWord = (text: string) =>
  anyPropertySearch(
    dto("common.search.StringMatchesValue", { value: escapeWildcards(text) }),
  );

const anyPropertySearch = (fieldValue: unknown) =>
  dto("common.search.AnyPropertySearchCriteria", {
    fieldName: "any",
    fieldType: "ANY_PROPERTY",
    fieldValue,
  });

export const withCodePart = (text: string) => codeSearch(contains(text));
export const withCodeStart = (text: string) => codeSearch(startsWith(text));

/** The path of an entity, e.g. `/LAB/PROJECT/OBJECT_1`. */
export const withIdentifierPart = (text: string) =>
  dto("common.search.IdentifierSearchCriteria", {
    fieldName: "identifier",
    fieldType: "ATTRIBUTE",
    fieldValue: contains(text),
  });

/** For entities with a name; openBIS 7 knows it by this code, too. */
export const withNamePart = (text: string) =>
  propertySearch("$NAME", contains(text));
export const withNameStart = (text: string) =>
  propertySearch("$NAME", startsWith(text));

export const withObjectType = (code: string) =>
  dto("sample.search.SampleTypeSearchCriteria", { criteria: [withCode(code)] });
export const withObjectTypePart = (text: string) =>
  dto("sample.search.SampleTypeSearchCriteria", {
    criteria: [withCodePart(text)],
  });

export const withDatasetTypePart = (text: string) =>
  dto("dataset.search.DataSetTypeSearchCriteria", {
    criteria: [withCodePart(text)],
  });

export const withCollectionType = (code: string) =>
  dto("experiment.search.ExperimentTypeSearchCriteria", {
    criteria: [withCode(code)],
  });

export const withCollectionTypePart = (text: string) =>
  dto("experiment.search.ExperimentTypeSearchCriteria", {
    criteria: [withCodePart(text)],
  });

export const WITHOUT_PROJECT = dto("project.search.NoProjectSearchCriteria");
export const WITHOUT_COLLECTION = dto(
  "experiment.search.NoExperimentSearchCriteria",
);

/**
 * Collections, objects, and datasets with the word in any of their values. It
 * has to start a word there: finding any part of a text took openBIS 7 up
 * to 5 s with 35,000 objects, and the results had no order.
 *
 * @param value Without a backslash, which this search cannot read
 */
export const everywhere = (value: string) =>
  dto("global.search.GlobalSearchCriteria", {
    operator: "AND",
    criteria: [
      dto("global.search.GlobalSearchTextCriteria", {
        fieldName: "anything",
        fieldType: "ANY_FIELD",
        fieldValue: dto("common.search.StringStartsWithValue", { value }),
      }),
      dto("global.search.GlobalSearchObjectKindCriteria", {
        objectKinds: ["SAMPLE", "EXPERIMENT", "DATA_SET"],
      }),
    ],
  });
