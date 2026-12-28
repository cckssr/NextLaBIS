import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { OpenbisError } from "@/lib/openbis/OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import type { Ref } from "@/lib/openbis/dto";
import {
  planMockData,
  type MockDataPlan,
  type PlannedAssignment,
  type PlannedEntity,
  type PlannedPropertyType,
  type PlannedType,
} from "./planMockData";

/** Requests of openBIS have the legacy names of the entity kinds. */
const API = {
  COLLECTION: {
    enum: "EXPERIMENT",
    dto: "experiment.create.ExperimentTypeCreation",
    options: "experiment.fetchoptions.ExperimentTypeFetchOptions",
    update: "experiment.update.ExperimentTypeUpdate",
    methods: "ExperimentTypes",
  },
  OBJECT: {
    enum: "SAMPLE",
    dto: "sample.create.SampleTypeCreation",
    options: "sample.fetchoptions.SampleTypeFetchOptions",
    update: "sample.update.SampleTypeUpdate",
    methods: "SampleTypes",
  },
  DATASET: {
    enum: "DATA_SET",
    dto: "dataset.create.DataSetTypeCreation",
    options: "dataset.fetchoptions.DataSetTypeFetchOptions",
    update: "dataset.update.DataSetTypeUpdate",
    methods: "DataSetTypes",
  },
} as const;

const spaceId = (permId: string) => dto("space.id.SpacePermId", { permId });
const projectId = (identifier: string) =>
  dto("project.id.ProjectIdentifier", { identifier });
const collectionId = (identifier: string) =>
  dto("experiment.id.ExperimentIdentifier", { identifier });
const objectId = (identifier: string) =>
  dto("sample.id.SampleIdentifier", { identifier });
const datasetId = (permId: string) =>
  dto("dataset.id.DataSetPermId", { permId });
const typeId = (kind: string, permId: string) =>
  dto("entitytype.id.EntityTypePermId", { permId, entityKind: kind });
const vocabularyId = (permId: string) =>
  dto("vocabulary.id.VocabularyPermId", { permId });
const propertyTypeId = (permId: string) =>
  dto("property.id.PropertyTypePermId", { permId });
const pluginId = (permId: string) => dto("plugin.id.PluginPermId", { permId });
const materialId = (code: string, type: string) =>
  dto("material.id.MaterialPermId", { code, typeCode: type });

const ENTITY_ID = {
  COLLECTION: collectionId,
  OBJECT: objectId,
  DATASET: datasetId,
};

/** The id if there is something to reference, or `null`. */
const optional = <T>(toId: (key: string) => T, key: string | undefined) =>
  key === undefined ? null : toId(key);

/** Reads what the plan depends on. */
export async function createPlan(
  session: OpenbisSession,
): Promise<MockDataPlan> {
  const capabilities = await getServerCapabilities(session);
  const { objects } = await callOpenbis<{
    objects: { code: string; managedInternally: boolean }[];
  }>(session, "searchPropertyTypes", [
    dto("property.search.PropertyTypeSearchCriteria"),
    dto("property.fetchoptions.PropertyTypeFetchOptions"),
  ]);
  return planMockData({
    capabilities,
    internalCodes: new Set(
      objects.filter((o) => o.managedInternally).map((o) => o.code),
    ),
  });
}

/** The items whose id the server does not know. */
async function findMissing<T>(
  session: OpenbisSession,
  items: readonly T[],
  {
    get,
    options,
    toId,
  }: { get: string; options: string; toId: (item: T) => unknown },
): Promise<T[]> {
  const countFound = async (some: readonly T[]) => {
    const found = await callOpenbis<Record<string, unknown>>(session, get, [
      some.map(toId),
      dto(options),
    ]);
    return Object.keys(found).length;
  };
  // Usually the server has all of them or none.
  const count = await countFound(items);
  if (count === items.length) return [];
  if (count === 0) return [...items];
  const missing: T[] = [];
  for (const item of items)
    if ((await countFound([item])) === 0) missing.push(item);
  return missing;
}

/** How many of one kind there are, and how many the server lacks or has otherwise. */
export interface SeedResult {
  name: string;
  total: number;
  missing: number;
}

/**
 * Creates the mock data on an openBIS server, as far as it is missing there.
 * Never changes or deletes what exists, except that types of the script get
 * assignments they lack, and properties that the mocks no longer demand become
 * optional.
 *
 * @param write `false` only counts what is missing
 * @param log Gets what was created differently than planned
 */
export async function seedOpenbis(
  session: OpenbisSession,
  plan: MockDataPlan,
  write: boolean,
  log: (message: string) => void,
): Promise<SeedResult[]> {
  const results: SeedResult[] = [];

  /** Creates those of `items` whose id the server does not know. */
  async function addMissing<T>(
    name: string,
    items: readonly T[],
    step: {
      get: string;
      options: string;
      toId: (item: T) => unknown;
      create: string;
      toCreation: (item: T) => unknown;
      /** What to create instead if openBIS refuses it, and why. */
      fallback?: (item: T) => { creation: unknown; note: string } | null;
      /** Names the item in an error. */
      label: (item: T) => string;
    },
  ) {
    const missing = await findMissing(session, items, step);
    for (const item of write ? missing : []) {
      const create = (creation: unknown) =>
        callOpenbis(session, step.create, [[creation]]);
      try {
        const fallback = step.fallback?.(item);
        await create(step.toCreation(item)).catch(async (error) => {
          if (!fallback) throw error;
          await create(fallback.creation);
          log(`${step.label(item)}: ${fallback.note}. ${messageOf(error)}`);
        });
      } catch (error) {
        throw new Error(`${name}, ${step.label(item)}: ${messageOf(error)}`, {
          cause: error,
        });
      }
    }
    results.push({ name, total: items.length, missing: missing.length });
  }

  // Places ------------------------------------------------------------------

  await addMissing("Spaces", plan.spaces, {
    get: "getSpaces",
    options: "space.fetchoptions.SpaceFetchOptions",
    toId: ({ code }) => spaceId(code),
    create: "createSpaces",
    toCreation: (space) => dto("space.create.SpaceCreation", { ...space }),
    label: ({ code }) => code,
  });
  await addMissing("Projects", plan.projects, {
    get: "getProjects",
    options: "project.fetchoptions.ProjectFetchOptions",
    toId: ({ identifier }) => projectId(identifier),
    create: "createProjects",
    toCreation: ({ identifier, code, description }) =>
      dto("project.create.ProjectCreation", {
        code,
        description,
        spaceId: spaceId(identifier.split("/")[1]),
      }),
    label: ({ identifier }) => identifier,
  });

  // Types -------------------------------------------------------------------

  await addMissing("Vocabularies", plan.vocabularies, {
    get: "getVocabularies",
    options: "vocabulary.fetchoptions.VocabularyFetchOptions",
    toId: ({ code }) => vocabularyId(code),
    create: "createVocabularies",
    toCreation: ({ code, terms }) =>
      dto("vocabulary.create.VocabularyCreation", {
        code,
        terms: terms.map((term) =>
          dto("vocabulary.create.VocabularyTermCreation", {
            code: term.code,
            label: term.label,
            description: term.description,
            official: term.official ?? true,
          }),
        ),
      }),
    label: ({ code }) => code,
  });
  // Without assignments, because types and property types need each other.
  const typesOf = (kind: PlannedType["kind"]) =>
    plan.types.filter((type) => type.kind === kind);
  for (const [name, kind] of [
    ["Object types", "OBJECT"],
    ["Collection types", "COLLECTION"],
    ["Dataset types", "DATASET"],
  ] as const) {
    const api = API[kind];
    await addMissing(name, typesOf(kind), {
      get: `get${api.methods}`,
      options: api.options,
      toId: ({ code }) => typeId(api.enum, code),
      create: `create${api.methods}`,
      toCreation: ({ code, description, generatedCodePrefix }) =>
        dto(api.dto, {
          code,
          description,
          // Only object types have it.
          ...(kind === "OBJECT" && {
            generatedCodePrefix: generatedCodePrefix ?? code[4],
          }),
        }),
      label: ({ code }) => code,
    });
  }
  const materialTypes = [...new Set(plan.materials.map((m) => m.typeCode))];
  if (materialTypes.length > 0) {
    await addMissing("Material types", materialTypes, {
      get: "getMaterialTypes",
      options: "material.fetchoptions.MaterialTypeFetchOptions",
      toId: (code) => typeId("MATERIAL", code),
      create: "createMaterialTypes",
      toCreation: (code) =>
        dto("material.create.MaterialTypeCreation", { code }),
      label: (code) => code,
    });
    await addMissing("Materials", plan.materials, {
      get: "getMaterials",
      options: "material.fetchoptions.MaterialFetchOptions",
      toId: ({ code, typeCode }) => materialId(code, typeCode),
      create: "createMaterials",
      toCreation: ({ code, typeCode }) =>
        dto("material.create.MaterialCreation", {
          code,
          typeId: typeId("MATERIAL", typeCode),
        }),
      label: ({ code }) => code,
    });
  }
  await addMissing("Property types", plan.propertyTypes, {
    get: "getPropertyTypes",
    options: "property.fetchoptions.PropertyTypeFetchOptions",
    toId: ({ code }) => propertyTypeId(code),
    create: "createPropertyTypes",
    toCreation: toPropertyTypeCreation,
    // openBIS 20.10 loads the schema of schemas from the internet.
    fallback: (type) =>
      type.schema
        ? {
            creation: toPropertyTypeCreation({ ...type, schema: undefined }),
            note: "created without its XML schema",
          }
        : null,
    label: ({ code }) => code,
  });
  await addMissing("Property scripts", plan.plugins, {
    get: "getPlugins",
    options: "plugin.fetchoptions.PluginFetchOptions",
    toId: ({ name }) => pluginId(name),
    create: "createPlugins",
    toCreation: ({ name, type, script }) =>
      dto("plugin.create.PluginCreation", {
        name,
        pluginType: type,
        entityKind: "SAMPLE",
        available: true,
        script,
      }),
    label: ({ name }) => name,
  });
  results.push(...(await updateAssignments(session, plan.types, write, log)));

  // Entities ----------------------------------------------------------------

  const store = await findDataStore(session);
  const missing = new Set<PlannedEntity>();
  for (const [name, kind] of [
    ["Collections", "COLLECTION"],
    ["Objects", "OBJECT"],
    ["Datasets", "DATASET"],
  ] as const) {
    const { methods, options } = ENTITY_API[kind];
    const ofKind = plan.entities.filter((entity) => entity.kind === kind);
    const missingOfKind = await findMissing(session, ofKind, {
      get: `get${methods}`,
      options,
      toId: ({ identifier }) => ENTITY_ID[kind](identifier),
    });
    for (const entity of missingOfKind) missing.add(entity);
    results.push({
      name,
      total: ofKind.length,
      missing: missingOfKind.length,
    });
  }
  // In the order of the plan, across the kinds.
  for (const entity of write ? plan.entities : []) {
    if (!missing.has(entity)) continue;
    try {
      await createEntity(session, entity, store);
    } catch (error) {
      throw new Error(`${entity.identifier}: ${messageOf(error)}`, {
        cause: error,
      });
    }
  }
  return results;
}

/** The first line of an error: openBIS adds the context of its server. */
function messageOf(error: unknown): string {
  const cause = error instanceof OpenbisError ? error.cause : undefined;
  return cause instanceof Error
    ? `${(error as Error).message} (${cause.message})`
    : (error as Error).message;
}

const toPropertyTypeCreation = (type: PlannedPropertyType) =>
  dto("property.create.PropertyTypeCreation", {
    code: type.code,
    label: type.label,
    // openBIS requires one.
    description: type.description || type.label,
    dataType: type.dataType === "OBJECT" ? "SAMPLE" : type.dataType,
    multiValue: type.multiValue ?? false,
    vocabularyId: optional(vocabularyId, type.vocabularyCode),
    sampleTypeId: optional(
      (code) => typeId("SAMPLE", code),
      type.objectTypeCode,
    ),
    schema: type.schema,
    metaData: type.metaData,
  });

const toAssignmentCreation = (assignment: PlannedAssignment) =>
  dto("property.create.PropertyAssignmentCreation", {
    propertyTypeId: propertyTypeId(assignment.propertyType.code),
    section: assignment.section,
    ordinal: assignment.ordinal,
    mandatory: assignment.mandatory,
    initialValueForExistingEntities: assignment.initialValue,
    showInEditView: assignment.showInEditView,
    showRawValueInForms: assignment.showRawValueInForms ?? false,
    pluginId: optional(pluginId, assignment.pluginName),
    // openBIS 20.10 ignores these.
    pattern: assignment.pattern,
    patternType: assignment.patternType,
    unique: assignment.unique ?? false,
  });

/** What the script reads of an assignment on the server. */
interface ServerAssignment {
  propertyType: Ref<{ code: string }>;
  plugin: Ref<{ name: string }> | null;
  section: string | null;
  ordinal: number;
  mandatory: boolean;
  showInEditView: boolean;
  showRawValueInForms: boolean;
  // Not on openBIS 20.10.
  pattern?: string | null;
  patternType?: string | null;
  unique?: boolean;
}

/**
 * Gives types of the script the assignments they lack, and makes properties
 * optional that are no longer mandatory in the mocks. The other way round
 * would need a value for every existing entity, so it is left out.
 */
async function updateAssignments(
  session: OpenbisSession,
  types: readonly PlannedType[],
  write: boolean,
  log: (message: string) => void,
): Promise<SeedResult[]> {
  const added = { name: "Property assignments", total: 0, missing: 0 };
  const relaxed = { name: "Properties to make optional", total: 0, missing: 0 };
  for (const type of types) {
    const api = API[type.kind];
    const id = typeId(api.enum, type.code);
    const found = await callOpenbis<
      Record<string, { propertyAssignments: Ref<ServerAssignment>[] }>
    >(session, `get${api.methods}`, [
      [id],
      dto(api.options, {
        propertyAssignments: dto(
          "property.fetchoptions.PropertyAssignmentFetchOptions",
          {
            propertyType: dto("property.fetchoptions.PropertyTypeFetchOptions"),
            plugin: dto("plugin.fetchoptions.PluginFetchOptions"),
          },
        ),
      }),
    ]);
    const reader = createDtoReader(found);
    const existing = Object.values(found)
      .flatMap((t) => t.propertyAssignments)
      .map((ref) => {
        const assignment = reader.read(ref);
        return {
          ...assignment,
          code: reader.read(assignment.propertyType).code,
          pluginName:
            assignment.plugin === null
              ? undefined
              : reader.read(assignment.plugin).name,
        };
      });
    const existingCodes = new Set(existing.map(({ code }) => code));
    const missing = type.assignments.filter(
      ({ propertyType }) => !existingCodes.has(propertyType.code),
    );
    added.total += type.assignments.length;
    added.missing += missing.length;

    const optionalCodes = new Set(
      type.assignments
        .filter(({ mandatory }) => !mandatory)
        .map(({ propertyType }) => propertyType.code),
    );
    const toRelax = existing.filter(
      ({ code, mandatory }) => mandatory && optionalCodes.has(code),
    );
    relaxed.total += toRelax.length;
    relaxed.missing += toRelax.length;
    for (const { code } of toRelax)
      log(
        `${type.code}: ${code} ${write ? "is now" : "would become"} optional`,
      );

    if (!write) continue;
    const update = async (action: unknown) => {
      try {
        await callOpenbis(session, `update${api.methods}`, [
          [
            dto(api.update, {
              typeId: id,
              propertyAssignments: dto(
                "entitytype.update.PropertyAssignmentListUpdateValue",
                { actions: [action] },
              ),
            }),
          ],
        ]);
      } catch (error) {
        throw new Error(`Assignments of ${type.code}: ${messageOf(error)}`, {
          cause: error,
        });
      }
    };
    // openBIS changes an assignment only as part of the whole list. It would
    // delete one that is not in it, with all its values, so all are sent.
    if (toRelax.length > 0)
      await update(
        dto("common.update.ListUpdateActionSet", {
          items: existing.map((assignment) =>
            dto("property.create.PropertyAssignmentCreation", {
              propertyTypeId: propertyTypeId(assignment.code),
              section: assignment.section,
              ordinal: assignment.ordinal,
              mandatory: assignment.mandatory && !toRelax.includes(assignment),
              showInEditView: assignment.showInEditView,
              showRawValueInForms: assignment.showRawValueInForms,
              pluginId: optional(pluginId, assignment.pluginName),
              pattern: assignment.pattern,
              patternType: assignment.patternType,
              unique: assignment.unique,
            }),
          ),
        }),
      );
    if (missing.length > 0)
      await update(
        dto("common.update.ListUpdateActionAdd", {
          items: missing.map(toAssignmentCreation),
        }),
      );
  }
  return [added, relaxed];
}

/** Creates one entity; everything it refers to has to exist. */
export async function createEntity(
  session: OpenbisSession,
  entity: PlannedEntity,
  store: string | null,
): Promise<string> {
  const [id] = await callOpenbis<{ permId: string }[]>(
    session,
    `create${ENTITY_API[entity.kind].methods}`,
    [[toCreation(entity, store)]],
  );
  return id.permId;
}

/** Datasets need a data store, even without files. */
export async function findDataStore(
  session: OpenbisSession,
): Promise<string | null> {
  const { objects } = await callOpenbis<{ objects: { code: string }[] }>(
    session,
    "searchDataStores",
    [
      dto("datastore.search.DataStoreSearchCriteria"),
      dto("datastore.fetchoptions.DataStoreFetchOptions"),
    ],
  );
  return objects[0]?.code ?? null;
}

const toTagIds = (tags: string[]) =>
  tags.map((code) => dto("tag.id.TagCode", { code }));

function toCreation(entity: PlannedEntity, store: string | null) {
  const { kind, code, typeCode, properties, tags } = entity;
  const common = {
    code,
    typeId: typeId(API[kind].enum, typeCode),
    properties,
    tagIds: toTagIds(tags),
  };
  switch (kind) {
    case "COLLECTION":
      return dto("experiment.create.ExperimentCreation", {
        ...common,
        projectId: optional(projectId, entity.project),
      });
    case "OBJECT":
      return dto("sample.create.SampleCreation", {
        ...common,
        spaceId: optional(spaceId, entity.space),
        projectId: optional(projectId, entity.project),
        experimentId: optional(collectionId, entity.collection),
        containerId: optional(objectId, entity.container),
        parentIds: entity.parents.map(objectId),
      });
    case "DATASET":
      return dto("dataset.create.DataSetCreation", {
        ...common,
        dataSetKind: "CONTAINER",
        dataStoreId:
          store === null
            ? null
            : dto("datastore.id.DataStorePermId", { permId: store }),
        experimentId: optional(collectionId, entity.collection),
        sampleId: optional(objectId, entity.object),
        parentIds: entity.parents.map(datasetId),
        componentIds: entity.components.map(datasetId),
      });
  }
}

const ENTITY_API = {
  COLLECTION: {
    methods: "Experiments",
    options: "experiment.fetchoptions.ExperimentFetchOptions",
  },
  OBJECT: {
    methods: "Samples",
    options: "sample.fetchoptions.SampleFetchOptions",
  },
  DATASET: {
    methods: "DataSets",
    options: "dataset.fetchoptions.DataSetFetchOptions",
  },
};
