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
import type { EntityTypeDto, PropertyTypeDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchEntityTypeDto } from "./fetchEntityType";
import { NAMED_TYPE, PROPERTY_TYPE } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  datasets,
  objects,
  withCollectionType,
  withDatasetType,
  withObjectType,
} from "./searchCriteria";
import { toAssignments, toPropertyType } from "./toModel";

const REQUESTS = {
  OBJECT: {
    searchTypes: "searchSampleTypes",
    typeCriteria: dto("sample.search.SampleTypeSearchCriteria"),
    search: "searchSamples",
    ofType: (code: string) => objects(withObjectType(code)),
    count: dto("sample.fetchoptions.SampleFetchOptions", { count: 0 }),
  },
  COLLECTION: {
    searchTypes: "searchExperimentTypes",
    typeCriteria: dto("experiment.search.ExperimentTypeSearchCriteria"),
    search: "searchExperiments",
    ofType: (code: string) => collections(withCollectionType(code)),
    count: dto("experiment.fetchoptions.ExperimentFetchOptions", { count: 0 }),
  },
  DATASET: {
    searchTypes: "searchDataSetTypes",
    typeCriteria: dto("dataset.search.DataSetTypeSearchCriteria"),
    search: "searchDataSets",
    ofType: (code: string) => datasets(withDatasetType(code)),
    count: dto("dataset.fetchoptions.DataSetFetchOptions", { count: 0 }),
  },
};

const byCode = (a: { code: string }, b: { code: string }) =>
  a.code.localeCompare(b.code);

/** Loads the types of a kind, each with the properties it has. */
async function fetchTypes(session: OpenbisSession, kind: TypeKind) {
  const { searchTypes, typeCriteria } = REQUESTS[kind];
  const result = await callOpenbis<SearchResultDto<EntityTypeDto>>(
    session,
    searchTypes,
    [typeCriteria, NAMED_TYPE[kind]],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => {
    const { code, description, managedInternally } = reader.read(ref);
    return {
      kind,
      code,
      description: description || undefined,
      isInternal: managedInternally ?? false,
      assignments: toAssignments(reader, ref),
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
  const { search, ofType, count } = REQUESTS[kind];
  const [found, { totalCount }] = await Promise.all([
    fetchEntityTypeDto(session, kind, code),
    callOpenbis<SearchResultDto<unknown>>(session, search, [
      ofType(code),
      count,
    ]),
  ]);
  if (!found) return null;
  const { type, assignments } = found;
  return {
    kind,
    code: type.code,
    description: type.description || undefined,
    isInternal: type.managedInternally ?? false,
    generatedCodePrefix: type.generatedCodePrefix || undefined,
    assignments,
    entityCount: totalCount,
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

/** Loads all property types for a list, without the terms of vocabularies. */
export async function fetchPropertyTypeList(
  session: OpenbisSession,
): Promise<PropertyTypeSummary[]> {
  const [result, usage] = await Promise.all([
    callOpenbis<SearchResultDto<PropertyTypeDto>>(
      session,
      "searchPropertyTypes",
      [
        dto("property.search.PropertyTypeSearchCriteria"),
        dto("property.fetchoptions.PropertyTypeFetchOptions"),
      ],
    ),
    fetchUsage(session),
  ]);
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => toPropertyType(reader, reader.read(ref)))
    .map((type) =>
      toPropertyTypeSummary(type, usage.get(type.code)?.length ?? 0),
    )
    .sort(byCode);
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
  const [result, usage] = await Promise.all([
    callOpenbis<Record<string, PropertyTypeDto>>(session, "getPropertyTypes", [
      [dto("property.id.PropertyTypePermId", { permId: code })],
      PROPERTY_TYPE,
    ]),
    fetchUsage(session),
  ]);
  const [found] = Object.values(result);
  if (!found) return null;
  const propertyType = toPropertyType(createDtoReader(result), found);
  return { propertyType, usedIn: usage.get(propertyType.code) ?? [] };
}
