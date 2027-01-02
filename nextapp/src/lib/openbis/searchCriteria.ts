/** Search criteria that several requests share. */
import type {
  NumberSign,
  TextOperator,
} from "@/lib/search/advanced/resolveQuery";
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

/** Those with a parent or child that matches all of the criteria. */
export const objectsWith = (
  relation: "PARENTS" | "CHILDREN",
  criteria: unknown[],
) =>
  dto(
    `sample.search.Sample${relation === "PARENTS" ? "Parents" : "Children"}SearchCriteria`,
    { relation, operator: "AND", criteria },
  );
export const datasetsWith = (
  relation: "PARENTS" | "CHILDREN",
  criteria: unknown[],
) =>
  dto(
    `dataset.search.DataSet${relation === "PARENTS" ? "Parents" : "Children"}SearchCriteria`,
    { relation, operator: "AND", criteria },
  );

/**
 * Those that a search does not find, also those without a value.
 *
 * openBIS ignores this, and finds the opposite, for spaces and projects, and if
 * the search has another one of its kind or a relation in it.
 */
export const excluded = (found: Record<string, unknown>) => ({
  ...found,
  negated: true,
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

/** The value contains the text; a linked object is found by code and permId. */
export const withPropertyPart = (code: string, text: string) =>
  propertySearch(code, contains(text));

/** Which end of a range a value is; it belongs to the range. */
type RangeEnd = "from" | "to";

const NUMBER_VALUE: Record<NumberSign, string> = {
  "=": "NumberEqualToValue",
  "<": "NumberLessThanValue",
  "<=": "NumberLessThanOrEqualToValue",
  ">": "NumberGreaterThanValue",
  ">=": "NumberGreaterThanOrEqualToValue",
};

/** Fails if the property holds no numbers. */
export const withNumberProperty = (
  code: string,
  sign: NumberSign,
  value: number,
) =>
  dto("common.search.NumberPropertySearchCriteria", {
    fieldName: code,
    fieldType: "PROPERTY",
    fieldValue: dto(`common.search.${NUMBER_VALUE[sign]}`, { value }),
  });

/**
 * openBIS also takes dates as text. But when it reads several at once, it can
 * mix them up (seen in 7.1.0 and 20.10.13): then the search fails, or silently
 * finds something else.
 */
const dateValue = (end: RangeEnd, value: Date) =>
  dto(
    end === "from"
      ? "common.search.DateObjectLaterThanOrEqualToValue"
      : "common.search.DateObjectEarlierThanOrEqualToValue",
    { value: value.getTime() },
  );

/**
 * openBIS compares a DATE with the day that an instant has in the time zone of
 * the server. At this time, it is the same day from UTC-10 to UTC+13.
 */
export const instantOfDay = (day: string) => new Date(`${day}T10:00:00Z`);

/**
 * Fails if the property holds no dates.
 *
 * @param value For a DATE, see `instantOfDay`
 */
export const withDateProperty = (code: string, end: RangeEnd, value: Date) =>
  dto("common.search.DatePropertySearchCriteria", {
    fieldName: code,
    fieldType: "PROPERTY",
    fieldValue: dateValue(end, value),
  });

/** Fails if the property is not a BOOLEAN. */
export const withBooleanProperty = (code: string, fieldValue: boolean) =>
  dto("common.search.BooleanPropertySearchCriteria", {
    fieldName: code,
    fieldType: "PROPERTY",
    fieldValue,
  });

/** When an entity was created, or last changed. Spaces have only the first. */
export const withDate = (isCreated: boolean, end: RangeEnd, value: Date) =>
  dto(
    isCreated
      ? "common.search.RegistrationDateSearchCriteria"
      : "common.search.ModificationDateSearchCriteria",
    {
      fieldName: isCreated ? "registration_date" : "modification_date",
      fieldType: "ATTRIBUTE",
      fieldValue: dateValue(end, value),
    },
  );

/** Who created an entity, or last changed it. Spaces have only the first. */
export const withPerson = (role: "Registrator" | "Modifier", userId: string) =>
  dto(`person.search.${role}SearchCriteria`, {
    criteria: [
      dto("person.search.UserIdSearchCriteria", {
        fieldName: "userId",
        fieldType: "ATTRIBUTE",
        fieldValue: equals(userId),
      }),
    ],
  });

/** Entries of the log of the server; only an administrator may search it. */
export const events = (criteria: unknown[], operator: "AND" | "OR" = "AND") =>
  search("event.search.EventSearchCriteria", criteria, operator);

const eventSearch = (name: string, field: string, fieldValue: unknown) =>
  dto(`event.search.Event${name}SearchCriteria`, {
    fieldName: `event_${field}`,
    fieldType: "ATTRIBUTE",
    fieldValue,
  });

/** e.g. `DELETION`. */
export const withEventType = (type: string) =>
  eventSearch("Type", "type", type);
export const withEventEntityType = (type: string) =>
  eventSearch("EntityType", "entity_type", type);

/**
 * The text is a part of the identifier, the place, or the reason. The code of
 * a deleted object or collection is in none of them.
 */
export const withEventText = (text: string) =>
  events(
    [
      eventSearch("Identifier", "identifier", contains(text)),
      eventSearch("Description", "description", contains(text)),
      eventSearch("EntitySpace", "entity_space", contains(text)),
      eventSearch("EntityProject", "entity_project", contains(text)),
      eventSearch("Reason", "reason", contains(text)),
    ],
    "OR",
  );

/** A tag of the user. Fails for spaces and projects, which have none. */
export const withTag = (code: string) =>
  dto("tag.search.TagSearchCriteria", { criteria: [withCode(code)] });

/**
 * openBIS reads `?` and `*` as wildcards. It cannot find a backslash at the end
 * of a text, however it is escaped, so `?` stands for each: any one character.
 */
const escapeWildcards = (text: string) =>
  text.replace(/[\\?*]/g, (sign) => (sign === "\\" ? "?" : `\\${sign}`));

/** In upper or lower case. */
const contains = (text: string) =>
  dto("common.search.StringContainsValue", { value: escapeWildcards(text) });

const startsWith = (value: string) =>
  dto("common.search.StringStartsWithValue", {
    value: escapeWildcards(value),
  });

/** How each operator of an advanced search compares a text. */
const TEXT_VALUE: Record<TextOperator, (text: string) => unknown> = {
  is: (text) => equals(escapeWildcards(text)),
  // `*` and `?` keep their meaning.
  like: (text) => equals(text.replaceAll("\\", "?")),
  contains: (text) => contains(text),
  starts: (text) => startsWith(text),
  ends: (value) =>
    dto("common.search.StringEndsWithValue", { value: escapeWildcards(value) }),
  word: (value) =>
    dto("common.search.StringMatchesValue", { value: escapeWildcards(value) }),
};

export const withPropertyText = (
  code: string,
  operator: TextOperator,
  text: string,
) => propertySearch(code, TEXT_VALUE[operator](text));
export const withAnyPropertyText = (operator: TextOperator, text: string) =>
  anyPropertySearch(TEXT_VALUE[operator](text));
/** All codes are in upper case. This cannot look for a word, but a code is one. */
export const withCodeText = (operator: TextOperator, text: string) =>
  codeSearch(
    TEXT_VALUE[operator === "word" ? "is" : operator](text.toUpperCase()),
  );

/** Any property with this text, or with other forms of an English word. */
export const withAnyPropertyPart = (text: string) =>
  anyPropertySearch(contains(text));
export const withAnyPropertyWord = (text: string) =>
  anyPropertySearch(TEXT_VALUE.word(text));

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

export const withDatasetType = (code: string) =>
  dto("dataset.search.DataSetTypeSearchCriteria", {
    criteria: [withCode(code)],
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
