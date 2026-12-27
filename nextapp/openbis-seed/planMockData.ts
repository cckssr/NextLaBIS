import {
  allMockCollections,
  allMockDatasets,
  allMockObjects,
  allMockProjects,
  allMockSpaces,
} from "@/lib/mocks/mockEntities";
import { getMockProperties } from "@/lib/mocks/mockEntityProperties";
import { findMockObjectType } from "@/lib/mocks/objectTypes/mockObjectTypes";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
} from "@/lib/model/OpenBISModel";
import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyValue,
} from "@/lib/properties/model";

/**
 * Starts the code of everything the script creates. Spaces need it as well as
 * types, because both are known on the whole server.
 */
export const SEED_PREFIX = "NLB_";

type MockEntity = OpenbisCollection | OpenbisObject | OpenbisDataset;
type EntityKind = MockEntity["kind"];

export interface PlannedAssignment extends Omit<PropertyAssignment, "plugin"> {
  /** Name of the script that computes or manages the value. */
  pluginName?: string;
  /** openBIS 7 fails without one if a mandatory property has a pattern. */
  initialValue?: RawPropertyValue;
}

export interface PlannedType {
  kind: EntityKind;
  code: string;
  description?: string;
  generatedCodePrefix?: string;
  assignments: PlannedAssignment[];
}

/** A property type that has to be created. */
export interface PlannedPropertyType extends PropertyTypeDefinition {
  vocabularyCode?: string;
}

export interface PlannedPlugin {
  name: string;
  type: "DYNAMIC_PROPERTY" | "MANAGED_PROPERTY";
  script: string;
}

/** A collection, an object, or a dataset. All references are identifiers. */
export interface PlannedEntity {
  kind: EntityKind;
  /** For datasets the code, which is also the permId. */
  identifier: string;
  code: string;
  typeCode: string;
  /** Where it is, as far as the mock says so. */
  space?: string;
  project?: string;
  collection?: string;
  object?: string;
  container?: string;
  parents: string[];
  /** Only for datasets; the components of an object name their container. */
  components: string[];
  tags: string[];
  /** Values to send. */
  properties: Record<string, RawPropertyValue>;
  /** Values that a script of openBIS computes. */
  computed: Record<string, RawPropertyValue>;
}

export interface MockDataPlan {
  spaces: { code: string; description?: string }[];
  projects: { identifier: string; code: string; description?: string }[];
  vocabularies: {
    code: string;
    terms: NonNullable<PropertyTypeDefinition["vocabularyTerms"]>;
  }[];
  materials: { code: string; typeCode: string }[];
  propertyTypes: PlannedPropertyType[];
  plugins: PlannedPlugin[];
  types: PlannedType[];
  /** In an order in which each one needs only those before it. */
  entities: PlannedEntity[];
  /** Where the server gets something else than the mock has. */
  notes: string[];
}

/** What of the server decides how the mock data has to look there. */
export interface PlanTarget {
  capabilities: ServerCapabilities;
  /** Codes of the property types that openBIS defines itself. */
  internalCodes: ReadonlySet<string>;
}

const prefixed = (code: string) => SEED_PREFIX + code.toUpperCase();

/** `/LAB/EQUIPMENT/SMU_01` → `/NLB_LAB/EQUIPMENT/SMU_01` */
const toIdentifier = (identifier: string) =>
  `/${prefixed(identifier.slice(1))}`;

/** `/NLB_SPACE/PROJECT/PLATE:WELL` → `WELL` */
const codeOf = (identifier: string) => identifier.split(/[/:]/).at(-1)!;

/** openBIS stores neither an empty text nor an empty list. */
const isEmpty = (value: RawPropertyValue | undefined) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

/** The values as a Python dictionary; JSON is one as long as it is ASCII. */
const toDynamicScript = (values: Record<string, RawPropertyValue>) =>
  `VALUES = ${JSON.stringify(values)}

def calculate():
    return VALUES.get(entity.code())
`;

const MANAGED_SCRIPT = `def configure_ui():
    pass
`;

/**
 * Translates the mock data into what a server can store. Decides everything
 * that needs no request, so a dry run and the tests use it as well.
 */
export function planMockData({
  capabilities,
  internalCodes,
}: PlanTarget): MockDataPlan {
  const notes: string[] = [];
  const mocks: MockEntity[] = [
    ...allMockCollections,
    ...allMockObjects,
    ...allMockDatasets,
  ];

  // Mock identifiers can repeat, those of openBIS cannot.
  const identifiers = new Map<string, string>();
  const taken = new Set<string>();
  for (const mock of mocks) {
    const wanted =
      mock.kind === "DATASET"
        ? prefixed(mock.code)
        : toIdentifier(mock.identifier);
    let identifier = wanted;
    for (let n = 2; taken.has(identifier); n++) identifier = `${wanted}_${n}`;
    if (identifier !== wanted)
      notes.push(`${identifier}: the mock has ${wanted} twice`);
    taken.add(identifier);
    identifiers.set(mock.permId, identifier);
    // Some values of the mocks reference an object by its identifier.
    if ("identifier" in mock && !identifiers.has(mock.identifier))
      identifiers.set(mock.identifier, identifier);
  }
  const identifierOf = (ref: { permId: string } | null | undefined) =>
    ref ? identifiers.get(ref.permId) : undefined;

  // Property types ----------------------------------------------------------

  const isSupported = ({ dataType, multiValue }: PropertyTypeDefinition) => {
    if (dataType === "MATERIAL") return capabilities.material;
    if (dataType === "JSON" || dataType.startsWith("ARRAY_"))
      return capabilities.arrayAndJsonTypes;
    return !multiValue || capabilities.multiValue;
  };

  /** The code on the server: its own one for what openBIS defines. */
  const toPropertyCode = (
    code: string,
    assignments: readonly PropertyAssignment[],
  ) => {
    // Next to `$NAME`, `NAME` is a property of the lab.
    const isOwn = assignments.some((a) => a.propertyType.code === `$${code}`);
    const bare = code.replace(/^\$/, "");
    const internal = [`$${bare}`, bare].find((c) => internalCodes.has(c));
    return internal && !isOwn ? internal : prefixed(bare);
  };

  const propertyTypes = new Map<string, PlannedPropertyType>();
  const vocabularies = new Map<string, MockDataPlan["vocabularies"][number]>();
  const skipped = new Set<string>();

  const planPropertyType = (code: string, type: PropertyTypeDefinition) => {
    if (internalCodes.has(code) || propertyTypes.has(code)) return;
    const vocabularyCode = type.vocabularyTerms && code.replaceAll(".", "_");
    if (vocabularyCode)
      vocabularies.set(vocabularyCode, {
        code: vocabularyCode,
        terms: type.vocabularyTerms!,
      });
    propertyTypes.set(code, {
      ...type,
      code,
      objectTypeCode: type.objectTypeCode && prefixed(type.objectTypeCode),
      vocabularyCode,
    });
  };

  // Entity types ------------------------------------------------------------

  // Entities of one type can have different assignments in the mocks: some
  // instruments have only a name.
  const assignmentsByType = new Map<string, PropertyAssignment[]>();
  const typeKey = (mock: MockEntity) => `${mock.kind} ${mock.type.code}`;
  for (const mock of mocks) {
    const { assignments } = getMockProperties(mock);
    const known = assignmentsByType.get(typeKey(mock));
    if (!known || assignments.length > known.length)
      assignmentsByType.set(typeKey(mock), assignments);
  }

  /** The first value any entity has, for mandatory ones that lack it. */
  const examples = new Map<string, RawPropertyValue>();
  const materials = new Map<string, { code: string; typeCode: string }>();

  /** A value in the form the server takes; `null` if it cannot. */
  const toValue = (
    { dataType }: PropertyTypeDefinition,
    value: RawPropertyValue | undefined,
  ): RawPropertyValue => {
    if (isEmpty(value)) return null;
    if (dataType === "OBJECT") {
      const targets = [value]
        .flat(2)
        .map((permId) => identifiers.get(String(permId)));
      if (targets.includes(undefined)) return null;
      return Array.isArray(value) ? (targets as string[]) : targets[0]!;
    }
    if (dataType === "MATERIAL") {
      const [, code, type] = String(value).match(/^(.+) \((.+)\)$/) ?? [];
      if (!code) return null;
      const material = { code, typeCode: prefixed(type) };
      const text = `${code} (${material.typeCode})`;
      materials.set(text, material);
      return text;
    }
    return value!;
  };

  for (const mock of mocks) {
    const { assignments, properties } = getMockProperties(mock);
    for (const { propertyType } of assignments) {
      if (!isSupported(propertyType) || examples.has(propertyType.code))
        continue;
      const value = toValue(propertyType, properties[propertyType.code]);
      if (value !== null) examples.set(propertyType.code, value);
    }
  }

  // Entities ----------------------------------------------------------------

  const computedValues = new Map<string, Record<string, RawPropertyValue>>();

  const planEntity = (mock: MockEntity): PlannedEntity => {
    const identifier = identifiers.get(mock.permId)!;
    const code = codeOf(identifier);
    const { properties: values } = getMockProperties(mock);
    const assignments = assignmentsByType.get(typeKey(mock))!;
    const properties: PlannedEntity["properties"] = {};
    const computed: PlannedEntity["computed"] = {};
    const borrowed: string[] = [];

    for (const { propertyType, mandatory, unique, plugin } of assignments) {
      if (!isSupported(propertyType)) continue;
      const serverCode = toPropertyCode(propertyType.code, assignments);
      let value = toValue(propertyType, values[propertyType.code]);
      if (plugin?.type === "DYNAMIC_PROPERTY") {
        if (value === null) continue;
        // Both versions store the text of an error instead of the object.
        if (propertyType.dataType === "OBJECT") {
          notes.push(
            `${identifier}: openBIS cannot compute the object ${serverCode}`,
          );
          continue;
        }
        computed[serverCode] = value;
        const byCode = computedValues.get(serverCode) ?? {};
        computedValues.set(serverCode, { ...byCode, [code]: value });
        continue;
      }
      if (value === null && mandatory) {
        const example = examples.get(propertyType.code);
        if (example === undefined)
          throw new Error(`No mock has a value for ${propertyType.code}`);
        value = unique ? `${example}-${code}` : example;
        borrowed.push(serverCode);
      }
      if (value !== null) properties[serverCode] = value;
    }

    if (borrowed.length > 0)
      notes.push(
        `${identifier}: mandatory, so taken from another entity: ${borrowed.join(", ")}`,
      );

    const isObject = mock.kind === "OBJECT";
    return {
      kind: mock.kind,
      identifier,
      code,
      typeCode: prefixed(mock.type.code),
      space: isObject && mock.space ? prefixed(mock.space.permId) : undefined,
      project:
        mock.kind !== "DATASET" && mock.project
          ? toIdentifier(mock.project.identifier!)
          : undefined,
      collection:
        mock.kind === "COLLECTION" ? undefined : identifierOf(mock.collection),
      object: mock.kind === "DATASET" ? identifierOf(mock.object) : undefined,
      container: isObject ? identifierOf(mock.container) : undefined,
      parents:
        mock.kind === "COLLECTION"
          ? []
          : (mock.parents ?? []).flatMap((ref) => identifierOf(ref) ?? []),
      components:
        mock.kind === "DATASET"
          ? (mock.components ?? []).flatMap((ref) => identifierOf(ref) ?? [])
          : [],
      // A tag is part of an address in openBIS, `/<user>/<tag>`.
      tags: (mock.tags ?? []).map(
        (tag) => SEED_PREFIX + tag.replaceAll("/", "-"),
      ),
      properties,
      computed,
    };
  };
  const entities = inOrder(mocks.map(planEntity));

  // Types, with the scripts that need the values of the entities ------------

  const plugins = new Map<string, PlannedPlugin>();
  const planType = (key: string, all: PropertyAssignment[]): PlannedType => {
    const [kind, code] = key.split(" ") as [EntityKind, string];
    const objectType = kind === "OBJECT" ? findMockObjectType(code) : undefined;
    const assignments: PlannedAssignment[] = [];
    for (const { plugin, ...assignment } of all) {
      const { propertyType } = assignment;
      const serverCode = toPropertyCode(propertyType.code, all);
      if (!isSupported(propertyType)) {
        skipped.add(serverCode);
        continue;
      }
      planPropertyType(serverCode, propertyType);
      const pluginName = plugin && serverCode.replaceAll(".", "_");
      if (plugin && pluginName)
        plugins.set(pluginName, {
          name: pluginName,
          type: plugin.type,
          script:
            plugin.type === "DYNAMIC_PROPERTY"
              ? toDynamicScript(computedValues.get(serverCode) ?? {})
              : MANAGED_SCRIPT,
        });
      assignments.push({
        ...assignment,
        propertyType: { ...propertyType, code: serverCode },
        // Before it computes a value, openBIS would refuse the entity.
        mandatory: assignment.mandatory && plugin?.type !== "DYNAMIC_PROPERTY",
        pluginName,
        initialValue:
          assignment.mandatory && assignment.pattern
            ? examples.get(propertyType.code)
            : undefined,
      });
    }
    return {
      kind,
      code: prefixed(code),
      description: objectType?.description,
      generatedCodePrefix: objectType?.generatedCodePrefix,
      assignments,
    };
  };
  const types = [...assignmentsByType].map(([key, all]) => planType(key, all));

  if (skipped.size > 0)
    notes.push(
      `This version of openBIS has no such data type: ${[...skipped].join(", ")}`,
    );
  if (allMockDatasets.length > 0)
    notes.push(
      "All datasets become containers without files, because files need the data store",
    );

  return {
    spaces: allMockSpaces.map(({ space }) => ({
      code: prefixed(space.code),
      description: space.description,
    })),
    projects: allMockProjects.map(({ identifier, code, description }) => ({
      identifier: toIdentifier(identifier),
      code,
      description,
    })),
    vocabularies: [...vocabularies.values()],
    materials: [...materials.values()],
    propertyTypes: [...propertyTypes.values()],
    plugins: [...plugins.values()],
    types,
    entities,
    notes,
  };
}

/** Sorts so that everything an entity references comes before it. */
function inOrder(entities: PlannedEntity[]): PlannedEntity[] {
  const byIdentifier = new Map(entities.map((e) => [e.identifier, e]));
  const ordered = new Set<PlannedEntity>();
  const visit = (entity: PlannedEntity, path: PlannedEntity[]) => {
    if (ordered.has(entity)) return;
    if (path.includes(entity))
      throw new Error(`${entity.identifier} references itself`);
    const references = [
      entity.collection,
      entity.object,
      entity.container,
      ...entity.parents,
      ...entity.components,
      ...Object.values(entity.properties).flat(2),
    ];
    for (const reference of references) {
      const target = byIdentifier.get(String(reference));
      if (target) visit(target, [...path, entity]);
    }
    ordered.add(entity);
  };
  for (const entity of entities) visit(entity, []);
  return [...ordered];
}
