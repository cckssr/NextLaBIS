/** The types themselves, for the pages that show them. */
import type {
  EntityTypeDetails,
  EntityTypeSummary,
  PropertyTypeDetails,
  PropertyTypeSummary,
  PropertyUsage,
  TypeKind,
} from "@/lib/masterdata/model";
import { toPropertyTypeSummary } from "@/lib/masterdata/propertyUsage";
import { TYPE_KINDS } from "@/lib/masterdata/typeHref";
import type {
  DeletionDto,
  EntityTypeDto,
  PropertyTypeDto,
  SearchResultDto,
} from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchEntityTypeDto, toDtoKind } from "./fetchEntityType";
import {
  LISTED_PROPERTY_TYPE,
  LISTED_TYPE,
  PROPERTY_TYPE,
} from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  withCollectionType,
  withDatasetType,
  withObjectType,
} from "./searchCriteria";
import { KIND_CRITERIA } from "./searchFilterCriteria";
import { withAnyValue } from "./advancedCriteria";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
} from "@/lib/properties/model";
import { toAssignments, toPropertyType } from "./toModel";

const REQUESTS = {
  OBJECT: {
    searchTypes: "searchSampleTypes",
    typeCriteria: dto("sample.search.SampleTypeSearchCriteria"),
    search: "searchSamples",
    ofType: withObjectType,
    count: dto("sample.fetchoptions.SampleFetchOptions", { count: 0 }),
  },
  COLLECTION: {
    searchTypes: "searchExperimentTypes",
    typeCriteria: dto("experiment.search.ExperimentTypeSearchCriteria"),
    search: "searchExperiments",
    ofType: withCollectionType,
    count: dto("experiment.fetchoptions.ExperimentFetchOptions", { count: 0 }),
  },
  DATASET: {
    searchTypes: "searchDataSetTypes",
    typeCriteria: dto("dataset.search.DataSetTypeSearchCriteria"),
    search: "searchDataSets",
    ofType: withDatasetType,
    count: dto("dataset.fetchoptions.DataSetFetchOptions", { count: 0 }),
  },
};

const byCode = (a: { code: string }, b: { code: string }) =>
  a.code.localeCompare(b.code);

/** 20.10 does not tell, but only its own types have its own assignments. */
const isInternalType = (
  { managedInternally }: EntityTypeDto,
  assignments: readonly PropertyAssignment[],
): boolean =>
  managedInternally ??
  assignments.some((assignment) => assignment.managedInternally);

/** Loads the types of a kind, each with the properties it has. */
async function fetchTypes(session: OpenbisSession, kind: TypeKind) {
  const { searchTypes, typeCriteria } = REQUESTS[kind];
  const result = await callOpenbis<SearchResultDto<EntityTypeDto>>(
    session,
    searchTypes,
    [typeCriteria, LISTED_TYPE[kind]],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => {
    const type = reader.read(ref);
    const { code, description } = type;
    const assignments = toAssignments(reader, ref);
    return {
      kind,
      code,
      description: description || undefined,
      isInternal: isInternalType(type, assignments),
      assignments,
    };
  });
}

/** Loads all types of a kind for a list. */
export async function fetchEntityTypeList(
  session: OpenbisSession,
  kind: TypeKind,
): Promise<EntityTypeSummary[]> {
  const types = await fetchTypes(session, kind);
  return types
    .map(({ code, description, isInternal, assignments }) => ({
      code,
      description,
      isInternal,
      fieldCount: assignments.length,
    }))
    .sort(byCode);
}

/** Counts the entities the user can see that match. */
export async function countMatches(
  session: OpenbisSession,
  kind: TypeKind,
  criteria: unknown,
): Promise<number> {
  const { search, count } = REQUESTS[kind];
  const { totalCount } = await callOpenbis<SearchResultDto<unknown>>(
    session,
    search,
    [criteria, count],
  );
  return totalCount;
}

/**
 * Counts the entities of a type that the user can see.
 *
 * @param withValueOf Only those that have a value of this property
 */
export async function countEntities(
  session: OpenbisSession,
  kind: TypeKind,
  typeCode: string,
  withValueOf?: PropertyTypeDefinition,
): Promise<number> {
  const { ofType } = REQUESTS[kind];
  const { all, any } = KIND_CRITERIA[kind];
  const values = withValueOf
    ? [
        any(
          ...withAnyValue({ id: "", propertyType: withValueOf }).map(
            (criteria) => all(...criteria),
          ),
        ),
      ]
    : [];
  return countMatches(session, kind, all(ofType(typeCode), ...values));
}

const TRASH = dto("deletion.fetchoptions.DeletionFetchOptions", {
  deletedObjects: dto("deletion.fetchoptions.DeletedObjectFetchOptions"),
});

/**
 * Counts the entities of a type in the trash. openBIS has no search for them,
 * so this loads what all deletions contain.
 */
export async function countEntitiesInTrash(
  session: OpenbisSession,
  kind: TypeKind,
  typeCode: string,
): Promise<number> {
  const result = await callOpenbis<SearchResultDto<DeletionDto>>(
    session,
    "searchDeletions",
    [dto("deletion.search.DeletionSearchCriteria"), TRASH],
  );
  const reader = createDtoReader(result);
  return result.objects
    .flatMap((deletion) => reader.read(deletion).deletedObjects)
    .map((object) => reader.read(object))
    .filter(
      ({ entityKind, entityTypeCode }) =>
        entityKind === toDtoKind(kind) && entityTypeCode === typeCode,
    ).length;
}

/**
 * Loads a type with all about its properties, and the number of its entities
 * the user can see.
 *
 * @returns `null` if there is no such type
 */
export async function fetchEntityTypeDetails(
  session: OpenbisSession,
  kind: TypeKind,
  code: string,
): Promise<EntityTypeDetails | null> {
  const [found, entityCount, limitedPropertyTypes] = await Promise.all([
    fetchEntityTypeDto(session, kind, code),
    countEntities(session, kind, code),
    kind === "OBJECT" ? fetchLimitedPropertyTypes(session, code) : [],
  ]);
  if (!found) return null;
  const { type, assignments, validationPlugin } = found;
  return {
    kind,
    code: type.code,
    description: type.description || undefined,
    isInternal: isInternalType(type, assignments),
    generatedCodePrefix: type.generatedCodePrefix || undefined,
    assignments,
    entityCount,
    limitedPropertyTypes,
    settings: {
      validationPlugin,
      autoGeneratedCode: type.autoGeneratedCode,
      subcodeUnique: type.subcodeUnique,
      mainDataSetPath: type.mainDataSetPath ?? undefined,
      mainDataSetPattern: type.mainDataSetPattern ?? undefined,
      disallowDeletion: type.disallowDeletion,
    },
  };
}

/** Loads which types have which property, by the code of the property. */
async function fetchUsage(
  session: OpenbisSession,
): Promise<Map<string, PropertyUsage[]>> {
  const types = await Promise.all(
    TYPE_KINDS.map((kind) => fetchTypes(session, kind)),
  );
  const usage = new Map<string, PropertyUsage[]>();
  for (const { kind, code: typeCode, assignments } of types.flatMap((list) =>
    list.sort(byCode),
  ))
    for (const { propertyType, mandatory } of assignments) {
      const usedIn = usage.get(propertyType.code) ?? [];
      usedIn.push({ kind, typeCode, mandatory });
      usage.set(propertyType.code, usedIn);
    }
  return usage;
}

/** Loads all property types without the terms of vocabularies. */
async function fetchPropertyTypes(
  session: OpenbisSession,
): Promise<PropertyTypeDefinition[]> {
  const result = await callOpenbis<SearchResultDto<PropertyTypeDto>>(
    session,
    "searchPropertyTypes",
    [dto("property.search.PropertyTypeSearchCriteria"), LISTED_PROPERTY_TYPE],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => toPropertyType(reader, reader.read(ref)));
}

/**
 * Loads the codes of the property types for objects of this type only. One
 * that has become a text since then is still among them, as in openBIS.
 */
export const fetchLimitedPropertyTypes = async (
  session: OpenbisSession,
  objectTypeCode: string,
): Promise<string[]> =>
  (await fetchPropertyTypes(session))
    .filter((type) => type.objectTypeCode === objectTypeCode)
    .map(({ code }) => code)
    .sort();

/** Loads all property types for a list. */
export async function fetchPropertyTypeList(
  session: OpenbisSession,
): Promise<PropertyTypeSummary[]> {
  const [types, usage] = await Promise.all([
    fetchPropertyTypes(session),
    fetchUsage(session),
  ]);
  return types
    .map((type) =>
      toPropertyTypeSummary(type, usage.get(type.code)?.length ?? 0),
    )
    .sort(byCode);
}

/** Loads a property type with its terms, or `null` if there is none. */
export async function fetchPropertyType(
  session: OpenbisSession,
  code: string,
): Promise<PropertyTypeDefinition | null> {
  const result = await callOpenbis<Record<string, PropertyTypeDto>>(
    session,
    "getPropertyTypes",
    [[dto("property.id.PropertyTypePermId", { permId: code })], PROPERTY_TYPE],
  );
  const [found] = Object.values(result);
  return found ? toPropertyType(createDtoReader(result), found) : null;
}

/**
 * Loads a property type and the types that have it.
 *
 * @returns `null` if there is no such property type
 */
export async function fetchPropertyTypeDetails(
  session: OpenbisSession,
  code: string,
): Promise<PropertyTypeDetails | null> {
  const [propertyType, usage] = await Promise.all([
    fetchPropertyType(session, code),
    fetchUsage(session),
  ]);
  return (
    propertyType && { propertyType, usedIn: usage.get(propertyType.code) ?? [] }
  );
}
