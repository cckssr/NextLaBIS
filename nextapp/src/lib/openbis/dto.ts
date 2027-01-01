/**
 * The parts of the openBIS V3 DTOs that NextLaBIS reads, with their legacy
 * names. Nothing outside `lib/openbis` uses these types.
 *
 * Every field a DTO has is always in the JSON. One that was not requested is
 * `null`, exactly like a relation that does not exist (decision 14); only
 * `fetchOptions` tells the two apart.
 */
import type { OpenbisRole, OpenbisRoleLevel } from "@/lib/model/OpenBISModel";
import type {
  PropertyDataType,
  PropertyPatternType,
  RawPropertyValues,
} from "@/lib/properties/model";

/**
 * A DTO at its first place in an answer. Everywhere else openBIS writes only
 * its `@id`, a number; `DtoReader` finds the DTO again.
 */
export type Ref<T> = T | number;

export interface PersonDto {
  userId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
}

export interface RoleAssignmentDto {
  role: OpenbisRole;
  roleLevel: OpenbisRoleLevel;
  space: Ref<SpaceDto> | null;
  /** Either a user or a group has the role. */
  user: Ref<PersonDto> | null;
  authorizationGroup: Ref<{ users: Ref<PersonDto>[] | null }> | null;
}

/**
 * How long a value or a link was there. openBIS keeps an entry for each,
 * also for the current ones.
 */
export interface HistoryEntryDto {
  validFrom: number;
  /** `null` while it is still there. */
  validTo: number | null;
  /** Who entered it. */
  author: Ref<PersonDto> | null;
  /** The two fields of a `PropertyHistoryEntry`. */
  propertyName?: string;
  /** Always a text, whatever the type of the property. */
  propertyValue?: string | null;
  /** The two fields of a `RelationHistoryEntry`. */
  relationType?: string;
  relatedObjectId?: Ref<{ permId: string }>;
}

interface EntityDto {
  /** Repeats what was requested: `null` for a field that was not. */
  fetchOptions: Ref<Record<string, unknown>>;
  code: string;
  registrationDate: number;
  modificationDate: number;
  frozen: boolean;
  /** Never of a space. */
  history?: Ref<HistoryEntryDto>[] | null;
}

export interface SpaceDto extends EntityDto {
  permId: Ref<{ permId: string }>;
  description: string | null;
  frozenForProjects: boolean;
  frozenForSamples: boolean;
  registrator: Ref<PersonDto> | null;
  projects: Ref<ProjectDto>[] | null;
  samples: Ref<SampleDto>[] | null;
}

export interface ProjectDto extends EntityDto {
  permId: Ref<{ permId: string }>;
  identifier: Ref<{ identifier: string }>;
  description: string | null;
  frozenForExperiments: boolean;
  frozenForSamples: boolean;
  space: Ref<SpaceDto> | null;
  leader: Ref<PersonDto> | null;
  registrator: Ref<PersonDto> | null;
  modifier: Ref<PersonDto> | null;
  experiments: Ref<ExperimentDto>[] | null;
  samples: Ref<SampleDto>[] | null;
}

export interface VocabularyTermDto {
  code: string;
  label: string | null;
  description: string | null;
  ordinal: number | null;
  official: boolean;
}

export interface PropertyTypeDto {
  code: string;
  label: string;
  description: string | null;
  dataType: Exclude<PropertyDataType, "OBJECT"> | "SAMPLE";
  managedInternally: boolean;
  vocabulary: Ref<{
    code: string;
    terms: Ref<VocabularyTermDto>[] | null;
  }> | null;
  sampleType: Ref<{ code: string }> | null;
  schema: string | null;
  metaData: Record<string, string> | null;
  /** Missing on 20.10. */
  multiValue?: boolean;
}

export interface PropertyAssignmentDto {
  propertyType: Ref<PropertyTypeDto>;
  section: string | null;
  ordinal: number;
  mandatory: boolean;
  showInEditView: boolean;
  showRawValueInForms: boolean;
  plugin: Ref<{ name: string; pluginType: string }> | null;
  /** Missing on 20.10, as the three below. */
  pattern?: string | null;
  patternType?: PropertyPatternType | null;
  unique?: boolean;
  /** Missing on 20.10. */
  managedInternally?: boolean;
  /** Who added the property to the type; only if it was requested. */
  registrator?: Ref<PersonDto> | null;
  computedField?: string | null;
}

export interface EntityTypeDto {
  code: string;
  description: string | null;
  propertyAssignments: Ref<PropertyAssignmentDto>[] | null;
  /** Missing on 20.10. */
  managedInternally?: boolean;
  /** Only types of objects have one. */
  generatedCodePrefix?: string | null;
}

interface EntityWithPropertiesDto extends EntityDto {
  type: Ref<EntityTypeDto> | null;
  properties: RawPropertyValues | null;
  /**
   * The objects behind `SAMPLE` properties, by property code. openBIS 7
   * always sends a list, 20.10 a single DTO.
   */
  sampleProperties: Record<string, Ref<SampleDto> | Ref<SampleDto>[]> | null;
  tags: Ref<{ code: string }>[] | null;
  registrator: Ref<PersonDto> | null;
  modifier: Ref<PersonDto> | null;
}

export interface ExperimentDto extends EntityWithPropertiesDto {
  permId: Ref<{ permId: string }>;
  identifier: Ref<{ identifier: string }>;
  project: Ref<ProjectDto> | null;
  samples: Ref<SampleDto>[] | null;
  dataSets: Ref<DataSetDto>[] | null;
  frozenForSamples: boolean;
  frozenForDataSets: boolean;
  /** When its own files were locked. Missing on 20.10. */
  immutableDataDate?: number | null;
}

export interface SampleDto extends EntityWithPropertiesDto {
  permId: Ref<{ permId: string }>;
  identifier: Ref<{ identifier: string }>;
  frozenForParents: boolean;
  frozenForChildren: boolean;
  frozenForComponents: boolean;
  frozenForDataSets: boolean;
  /** When its own files were locked. Missing on 20.10. */
  immutableDataDate?: number | null;
  space: Ref<SpaceDto> | null;
  project: Ref<ProjectDto> | null;
  experiment: Ref<ExperimentDto> | null;
  parents: Ref<SampleDto>[] | null;
  children: Ref<SampleDto>[] | null;
  container: Ref<SampleDto> | null;
  components: Ref<SampleDto>[] | null;
  dataSets: Ref<DataSetDto>[] | null;
}

export interface DataSetDto extends EntityWithPropertiesDto {
  permId: Ref<{ permId: string }>;
  kind: "PHYSICAL" | "CONTAINER" | "LINK";
  measured: boolean;
  postRegistered: boolean;
  dataProducer: string | null;
  dataProductionDate: number | null;
  accessDate: number | null;
  dataStore: Ref<{ code: string }> | null;
  experiment: Ref<ExperimentDto> | null;
  sample: Ref<SampleDto> | null;
  parents: Ref<DataSetDto>[] | null;
  children: Ref<DataSetDto>[] | null;
  containers: Ref<DataSetDto>[] | null;
  components: Ref<DataSetDto>[] | null;
  frozenForParents: boolean;
  frozenForChildren: boolean;
  frozenForComponents: boolean;
  frozenForContainers: boolean;
}

/** A file or folder of a dataset, from the data store server. */
export interface DataSetFileDto {
  /** Without a slash at the start; empty for the dataset itself. */
  path: string;
  directory: boolean;
  fileLength: number;
}

/** The answer of a search. */
export interface DeletedObjectDto {
  entityTypeCode: string;
  entityKind: "EXPERIMENT" | "SAMPLE" | "DATA_SET";
}

/** An entry of the trash. */
export interface DeletionDto {
  deletedObjects: Ref<DeletedObjectDto>[];
}

export interface SearchResultDto<T> {
  objects: Ref<T>[];
  /** Of all matches, also if the request limits how many are sent. */
  totalCount: number;
}
