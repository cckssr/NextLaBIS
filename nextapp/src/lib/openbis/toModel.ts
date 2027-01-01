/** Translates DTOs of openBIS into the model of NextLaBIS. */
import type {
  EntityRef,
  EntityTypeRef,
  OpenbisCollection,
  OpenbisDataset,
  OpenbisEntityKind,
  OpenbisObject,
  OpenbisPermId,
  OpenbisProject,
  OpenbisSpace,
  PersonRef,
  Rel,
} from "@/lib/model/OpenBISModel";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type {
  PropertyAssignment,
  PropertyPlugin,
  PropertyTypeDefinition,
  RawPropertyValues,
  VocabularyTerm,
} from "@/lib/properties/model";
import { getEntityName } from "@/lib/entities/getEntityName";
import type { WithName } from "@/lib/entities/model";
import type {
  DataSetDto,
  EntityTypeDto,
  ExperimentDto,
  PersonDto,
  ProjectDto,
  PropertyAssignmentDto,
  PropertyTypeDto,
  Ref,
  SampleDto,
  SpaceDto,
  VocabularyTermDto,
} from "./dto";
import type { DtoReader } from "./dtoReader";

/** What all entity DTOs have that a reference needs. */
interface ReferableDto {
  permId: Ref<{ permId: string }>;
  code: string;
  identifier?: Ref<{ identifier: string }>;
}

/** openBIS sends `null` or "" for a text nobody entered. */
const text = (value: string | null) => value || undefined;

const permIdOf = (reader: DtoReader, dto: ReferableDto) =>
  reader.read(dto.permId).permId as OpenbisPermId;

/** Whether the field was requested, so that `null` means "does not exist". */
function isLoaded<T extends { fetchOptions: Ref<Record<string, unknown>> }>(
  reader: DtoReader,
  dto: T,
  field: keyof T & string,
): boolean {
  return reader.read(dto.fetchOptions)[field] != null;
}

export function toRef<K extends OpenbisEntityKind>(
  reader: DtoReader,
  kind: K,
  ref: Ref<ReferableDto>,
): EntityRef<K> {
  const dto = reader.read(ref);
  return {
    kind,
    permId: permIdOf(reader, dto),
    code: dto.code,
    ...(dto.identifier !== undefined && {
      identifier: reader.read(dto.identifier).identifier,
    }),
  };
}

/** One related entity; `undefined` if it was not requested. */
function toRel<K extends OpenbisEntityKind, F extends string>(
  reader: DtoReader,
  dto: { fetchOptions: Ref<Record<string, unknown>> } & Record<
    F,
    Ref<ReferableDto> | null
  >,
  kind: K,
  field: F,
): Rel<EntityRef<K>> {
  if (!isLoaded(reader, dto, field)) return undefined;
  const ref = dto[field];
  return ref === null ? null : toRef(reader, kind, ref);
}

/** `undefined` if the person is unknown or was not requested. */
export function toPerson(
  reader: DtoReader,
  ref: Ref<PersonDto> | null,
): PersonRef | undefined {
  if (ref === null) return undefined;
  const { userId, firstName, lastName, email } = reader.read(ref);
  return {
    userId,
    firstName: text(firstName),
    lastName: text(lastName),
    email: text(email),
  };
}

function toTypeRef(
  reader: DtoReader,
  ref: Ref<EntityTypeDto> | null,
): EntityTypeRef {
  if (ref === null) throw new Error("The type of an entity was not requested");
  const { code, description } = reader.read(ref);
  return { code, description: text(description) };
}

const toTerm = (dto: VocabularyTermDto): VocabularyTerm => ({
  code: dto.code,
  label: dto.label || dto.code,
  description: text(dto.description),
  official: dto.official,
});

export function toPropertyType(
  reader: DtoReader,
  dto: PropertyTypeDto,
): PropertyTypeDefinition {
  const vocabulary =
    dto.vocabulary === null ? null : reader.read(dto.vocabulary);
  return {
    code: dto.code,
    label: dto.label,
    description: text(dto.description),
    dataType: dto.dataType === "SAMPLE" ? "OBJECT" : dto.dataType,
    multiValue: dto.multiValue ?? false,
    vocabularyCode: vocabulary?.code,
    vocabularyTerms: vocabulary?.terms
      ?.map((term) => reader.read(term))
      .sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0))
      .map(toTerm),
    objectTypeCode:
      dto.sampleType === null ? undefined : reader.read(dto.sampleType).code,
    metaData: dto.metaData ?? undefined,
    schema: text(dto.schema),
    managedInternally: dto.managedInternally,
  };
}

function toPlugin(
  reader: DtoReader,
  ref: PropertyAssignmentDto["plugin"],
): PropertyPlugin | undefined {
  if (ref === null) return undefined;
  const { name, pluginType } = reader.read(ref);
  return pluginType === "DYNAMIC_PROPERTY" || pluginType === "MANAGED_PROPERTY"
    ? { name, type: pluginType }
    : undefined;
}

/** openBIS 20.10 only refuses to change what its own user added. */
function isInternal(reader: DtoReader, dto: PropertyAssignmentDto): boolean {
  if (dto.managedInternally !== undefined) return dto.managedInternally;
  return (
    reader.read(dto.propertyType).managedInternally === true &&
    dto.registrator != null &&
    reader.read(dto.registrator).userId === "system"
  );
}

/** The properties of a type in display order. */
export function toAssignments(
  reader: DtoReader,
  type: Ref<EntityTypeDto> | null,
): PropertyAssignment[] {
  if (type === null) throw new Error("The type of an entity was not requested");
  return (reader.read(type).propertyAssignments ?? [])
    .map((ref) => reader.read(ref))
    .sort((a, b) => a.ordinal - b.ordinal)
    .map((dto) => ({
      propertyType: toPropertyType(reader, reader.read(dto.propertyType)),
      mandatory: dto.mandatory,
      section: text(dto.section),
      ordinal: dto.ordinal,
      showInEditView: dto.showInEditView,
      showRawValueInForms: dto.showRawValueInForms,
      pattern: dto.pattern ?? undefined,
      patternType: dto.patternType ?? undefined,
      unique: dto.unique ?? false,
      plugin: toPlugin(reader, dto.plugin),
      managedInternally: isInternal(reader, dto),
      computedField: dto.computedField,
    }));
}

/**
 * The property values as openBIS sent them. The answer has no entry for a
 * property without a value.
 */
export function toProperties(
  reader: DtoReader,
  dto: ExperimentDto | SampleDto | DataSetDto,
): RawPropertyValues {
  // Without the request, 20.10 sends `null` and 7 sends `{}`.
  if (!isLoaded(reader, dto, "properties"))
    throw new Error("The properties of an entity were not requested");
  return dto.properties ?? {};
}

/** Name of an entity, or `null`; needs its type with the assignments. */
export function toName(
  reader: DtoReader,
  dto: ExperimentDto | SampleDto | DataSetDto,
) {
  return getEntityName(
    toAssignments(reader, dto.type),
    toProperties(reader, dto),
  );
}

export function toSpace(reader: DtoReader, dto: SpaceDto): OpenbisSpace {
  return {
    kind: "SPACE",
    permId: permIdOf(reader, dto),
    code: dto.code,
    description: text(dto.description),
    registrationDate: new Date(dto.registrationDate),
    modificationDate: new Date(dto.modificationDate),
    registrator: toPerson(reader, dto.registrator),
    frozen: dto.frozen,
    frozenForProjects: dto.frozenForProjects,
    frozenForObjects: dto.frozenForSamples,
  };
}

export function toProject(
  reader: DtoReader,
  ref: Ref<ProjectDto>,
): OpenbisProject {
  const dto = reader.read(ref);
  return {
    kind: "PROJECT",
    permId: permIdOf(reader, dto),
    code: dto.code,
    identifier: reader.read(dto.identifier).identifier,
    description: text(dto.description),
    space: toRel(reader, dto, "SPACE", "space"),
    leader: isLoaded(reader, dto, "leader")
      ? (toPerson(reader, dto.leader) ?? null)
      : undefined,
    registrationDate: new Date(dto.registrationDate),
    modificationDate: new Date(dto.modificationDate),
    registrator: toPerson(reader, dto.registrator),
    modifier: toPerson(reader, dto.modifier),
    frozen: dto.frozen,
    frozenForCollections: dto.frozenForExperiments,
    frozenForObjects: dto.frozenForSamples,
  };
}

/** Only openBIS 7 has files that belong to an entity itself. */
const toFileLock = ({
  immutableDataDate,
}: Pick<SampleDto | ExperimentDto, "immutableDataDate">) =>
  immutableDataDate === undefined
    ? {}
    : { frozenForFiles: immutableDataDate !== null };

export function toCollection(
  reader: DtoReader,
  dto: ExperimentDto,
): OpenbisCollection {
  return {
    kind: "COLLECTION",
    permId: permIdOf(reader, dto),
    code: dto.code,
    identifier: reader.read(dto.identifier).identifier,
    type: toTypeRef(reader, dto.type),
    project: toRel(reader, dto, "PROJECT", "project"),
    tags: dto.tags?.map((tag) => reader.read(tag).code),
    registrationDate: new Date(dto.registrationDate),
    modificationDate: new Date(dto.modificationDate),
    registrator: toPerson(reader, dto.registrator),
    modifier: toPerson(reader, dto.modifier),
    frozen: dto.frozen,
    frozenForObjects: dto.frozenForSamples,
    frozenForDatasets: dto.frozenForDataSets,
    ...toFileLock(dto),
  };
}

export function toObject(reader: DtoReader, dto: SampleDto): OpenbisObject {
  const objects = (field: "parents" | "children" | "components") =>
    dto[field]?.map((ref) => toRef(reader, "OBJECT", ref));

  return {
    kind: "OBJECT",
    permId: permIdOf(reader, dto),
    code: dto.code,
    identifier: reader.read(dto.identifier).identifier,
    type: toTypeRef(reader, dto.type),
    space: toRel(reader, dto, "SPACE", "space"),
    project: toRel(reader, dto, "PROJECT", "project"),
    collection: toRel(reader, dto, "COLLECTION", "experiment"),
    parents: objects("parents"),
    children: objects("children"),
    container: toRel(reader, dto, "OBJECT", "container"),
    components: objects("components"),
    tags: dto.tags?.map((tag) => reader.read(tag).code),
    registrationDate: new Date(dto.registrationDate),
    modificationDate: new Date(dto.modificationDate),
    registrator: toPerson(reader, dto.registrator),
    modifier: toPerson(reader, dto.modifier),
    frozen: dto.frozen,
    frozenForParents: dto.frozenForParents,
    frozenForChildren: dto.frozenForChildren,
    frozenForComponents: dto.frozenForComponents,
    frozenForDatasets: dto.frozenForDataSets,
    ...toFileLock(dto),
  };
}

export function toDataset(reader: DtoReader, dto: DataSetDto): OpenbisDataset {
  const datasets = (
    field: "parents" | "children" | "containers" | "components",
  ) => dto[field]?.map((ref) => toRef(reader, "DATASET", ref));
  const date = (value: number | null) =>
    value === null ? undefined : new Date(value);

  return {
    kind: "DATASET",
    datasetKind: dto.kind,
    permId: permIdOf(reader, dto),
    code: dto.code,
    type: toTypeRef(reader, dto.type),
    object: toRel(reader, dto, "OBJECT", "sample"),
    collection: toRel(reader, dto, "COLLECTION", "experiment"),
    parents: datasets("parents"),
    children: datasets("children"),
    containers: datasets("containers"),
    components: datasets("components"),
    dataStoreCode:
      dto.dataStore === null ? undefined : reader.read(dto.dataStore).code,
    dataProducer: text(dto.dataProducer),
    dataProductionDate: date(dto.dataProductionDate),
    accessDate: date(dto.accessDate),
    measured: dto.measured,
    postRegistered: dto.postRegistered,
    tags: dto.tags?.map((tag) => reader.read(tag).code),
    registrationDate: new Date(dto.registrationDate),
    modificationDate: new Date(dto.modificationDate),
    registrator: toPerson(reader, dto.registrator),
    modifier: toPerson(reader, dto.modifier),
    frozen: dto.frozen,
    frozenForParents: dto.frozenForParents,
    frozenForChildren: dto.frozenForChildren,
    frozenForComponents: dto.frozenForComponents,
    frozenForContainers: dto.frozenForContainers,
  };
}

/** A collection as lists show it. */
export function toCollectionRow(
  reader: DtoReader,
  ref: Ref<ExperimentDto>,
): WithName<OpenbisCollection> {
  const dto = reader.read(ref);
  return { ...toCollection(reader, dto), name: toName(reader, dto) };
}

/** An object as lists show it. */
export function toObjectRow(
  reader: DtoReader,
  ref: Ref<SampleDto>,
): WithName<OpenbisObject> {
  const dto = reader.read(ref);
  return { ...toObject(reader, dto), name: toName(reader, dto) };
}

/** A dataset as lists show it. */
export function toDatasetRow(
  reader: DtoReader,
  ref: Ref<DataSetDto>,
): WithName<OpenbisDataset> {
  const dto = reader.read(ref);
  return { ...toDataset(reader, dto), name: toName(reader, dto) };
}

/** What a field needs to know about an object it refers to. */
export function toReferenceObject(
  reader: DtoReader,
  ref: Parameters<typeof toObjectRow>[1],
): ObjectReferenceOption {
  const { permId, identifier, code, type, name } = toObjectRow(reader, ref);
  return {
    permId,
    identifier,
    code,
    objectTypeCode: type.code,
    name: name ?? undefined,
  };
}

/** The objects the OBJECT properties of an entity point to, each once. */
export function toReferenceObjects(
  reader: DtoReader,
  dto: Pick<SampleDto, "sampleProperties">,
): ObjectReferenceOption[] {
  const options = Object.values(dto.sampleProperties ?? {})
    .flat()
    .map((ref) => toReferenceObject(reader, ref));
  return [...new Map(options.map((o) => [o.permId, o])).values()];
}
