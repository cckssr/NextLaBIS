/** Search criteria that several requests share. */
import { dto } from "./rpc";

/** Everything that matches all of the criteria; without any, everything. */
const search = (type: string, criteria: unknown[]) =>
  dto(type, { criteria, operator: "AND" });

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

export const withCode = (code: string) =>
  dto("common.search.CodeSearchCriteria", {
    fieldName: "code",
    fieldType: "ATTRIBUTE",
    fieldValue: equals(code),
  });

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
  dto("common.search.StringPropertySearchCriteria", {
    fieldName: code,
    fieldType: "PROPERTY",
    fieldValue: equals(value),
  });

export const WITHOUT_PROJECT = dto("project.search.NoProjectSearchCriteria");
export const WITHOUT_COLLECTION = dto(
  "experiment.search.NoExperimentSearchCriteria",
);
