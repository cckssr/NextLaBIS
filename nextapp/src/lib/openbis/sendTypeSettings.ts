/** Creates, changes, and deletes types and property types. */
import type { TypeKind } from "@/lib/masterdata/model";
import { toTypeFields } from "@/lib/masterdata/typeFields";
import type {
  EntityTypeSettings,
  PropertyTypeSettings,
  TypeChangeFailure,
} from "@/lib/masterdata/typeSettings";
import type { PropertyDataType } from "@/lib/properties/model";
import { fetchEntityTypeDto, toTypeId } from "./fetchEntityType";
import { fetchLimitedPropertyTypes } from "./fetchTypeDefinitions";
import { getServerCapabilities } from "./getServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";
import { toListOperations } from "./sendTypeFields";

/** openBIS keeps it with the deletion, and demands one. */
const DELETION_REASON = "Deleted in NextLaBIS";

const METHODS: Record<TypeKind, { suffix: string; dtoPrefix: string }> = {
  OBJECT: { suffix: "SampleTypes", dtoPrefix: "sample" },
  COLLECTION: { suffix: "ExperimentTypes", dtoPrefix: "experiment" },
  DATASET: { suffix: "DataSetTypes", dtoPrefix: "dataset" },
};

const typeDto = (kind: TypeKind, action: string, end: string) => {
  const { suffix, dtoPrefix } = METHODS[kind];
  return `${dtoPrefix}.${action}.${suffix.slice(0, -1)}${end}`;
};

const toDataType = (dataType: PropertyDataType) =>
  dataType === "OBJECT" ? "SAMPLE" : dataType;

const toPropertyId = (code: string) =>
  dto("property.id.PropertyTypePermId", { permId: code });

const toPluginId = (name: string) =>
  dto("plugin.id.PluginPermId", { permId: name });

const changed = (value: unknown) =>
  dto("common.update.FieldUpdateValue", { value, isModified: true });

export async function sendNewPropertyType(
  session: OpenbisSession,
  settings: PropertyTypeSettings,
): Promise<void> {
  const { multiValue } = await getServerCapabilities(session);
  const { vocabularyCode, objectTypeCode, widget } = settings;
  await callOpenbis(session, "createPropertyTypes", [
    [
      dto("property.create.PropertyTypeCreation", {
        code: settings.code,
        label: settings.label,
        description: settings.description,
        dataType: toDataType(settings.dataType),
        vocabularyId:
          vocabularyCode &&
          dto("vocabulary.id.VocabularyPermId", { permId: vocabularyCode }),
        sampleTypeId: objectTypeCode && toTypeId("OBJECT", objectTypeCode),
        schema: settings.schema || null,
        metaData: widget ? { custom_widget: widget } : {},
        // 20.10 would ignore it without an error.
        ...(multiValue && { multiValue: settings.multiValue }),
      }),
    ],
  ]);
}

/** Changes some settings. What is fixed after the creation is left out. */
export async function sendPropertyTypeChanges(
  session: OpenbisSession,
  code: string,
  {
    label,
    description,
    dataType,
    schema,
    widget,
  }: Partial<PropertyTypeSettings>,
): Promise<void> {
  await callOpenbis(session, "updatePropertyTypes", [
    [
      dto("property.update.PropertyTypeUpdate", {
        typeId: toPropertyId(code),
        ...(label !== undefined && { label: changed(label) }),
        ...(description !== undefined && { description: changed(description) }),
        ...(schema !== undefined && { schema: changed(schema || null) }),
        // Unlike the others, a plain value.
        ...(dataType && { dataType: toDataType(dataType) }),
        ...(widget !== undefined && {
          metaData: dto("common.update.ListUpdateMapValues", {
            actions: [
              widget
                ? dto("common.update.ListUpdateActionAdd", {
                    items: [{ custom_widget: widget }],
                  })
                : dto("common.update.ListUpdateActionRemove", {
                    items: ["custom_widget"],
                  }),
            ],
          }),
        }),
      }),
    ],
  ]);
}

/** openBIS refuses it while a type has the property. */
export async function sendPropertyTypeDeletion(
  session: OpenbisSession,
  code: string,
): Promise<void> {
  await callOpenbis(session, "deletePropertyTypes", [
    [toPropertyId(code)],
    dto("property.delete.PropertyTypeDeletionOptions", {
      reason: DELETION_REASON,
    }),
  ]);
}

/** The operations that give a new type the properties of another one. */
async function toCopyOperations(
  session: OpenbisSession,
  kind: TypeKind,
  code: string,
  copyOf: string,
) {
  const [source, { majorVersion }] = await Promise.all([
    fetchEntityTypeDto(session, kind, copyOf),
    getServerCapabilities(session),
  ]);
  if (!source) throw new OpenbisError("notFound", `No type ${copyOf}`);
  const fields = toTypeFields(source.assignments);
  if (fields.length === 0) return [];
  return toListOperations(kind, code, fields, {
    // Those of the copy belong to the user, also if openBIS owns the original.
    stored: new Map(
      source.assignments.map((assignment) => [
        assignment.propertyType.code,
        { ...assignment, managedInternally: false },
      ]),
    ),
    newlyMandatory: fields.filter((f) => f.mandatory).map((f) => f.code),
    isOpenbis7: majorVersion === 7,
  });
}

/** @param copyOf Code of a type whose properties the new one gets */
export async function sendNewEntityType(
  session: OpenbisSession,
  kind: TypeKind,
  settings: EntityTypeSettings,
  copyOf?: string,
): Promise<void> {
  const { validationPlugin } = settings;
  const { suffix } = METHODS[kind];
  const creation = dto(typeDto(kind, "create", "Creation"), {
    code: settings.code,
    description: settings.description || null,
    validationPluginId: validationPlugin && toPluginId(validationPlugin),
    ...(kind === "OBJECT" && {
      generatedCodePrefix: settings.generatedCodePrefix,
      autoGeneratedCode: settings.autoGeneratedCode,
      subcodeUnique: settings.subcodeUnique,
    }),
    ...(kind === "DATASET" && {
      mainDataSetPath: settings.mainDataSetPath || null,
      mainDataSetPattern: settings.mainDataSetPattern || null,
      disallowDeletion: settings.disallowDeletion,
    }),
  });
  // All or nothing: a copy never stays without its properties.
  await callOpenbis(session, "executeOperations", [
    [
      dto(`${METHODS[kind].dtoPrefix}.create.Create${suffix}Operation`, {
        creations: [creation],
      }),
      ...(copyOf
        ? await toCopyOperations(session, kind, settings.code, copyOf)
        : []),
    ],
    dto("operation.SynchronousOperationExecutionOptions"),
  ]);
}

/** Which settings each kind has besides description and script. */
const OWN_SETTINGS: Record<TypeKind, (keyof EntityTypeSettings)[]> = {
  OBJECT: ["generatedCodePrefix", "autoGeneratedCode", "subcodeUnique"],
  COLLECTION: [],
  DATASET: ["mainDataSetPath", "mainDataSetPattern", "disallowDeletion"],
};

export async function sendEntityTypeChanges(
  session: OpenbisSession,
  kind: TypeKind,
  code: string,
  changes: Partial<EntityTypeSettings>,
): Promise<void> {
  const { description, validationPlugin } = changes;
  await callOpenbis(session, `update${METHODS[kind].suffix}`, [
    [
      dto(typeDto(kind, "update", "Update"), {
        typeId: toTypeId(kind, code),
        ...(description !== undefined && {
          description: changed(description || null),
        }),
        ...(validationPlugin !== undefined && {
          validationPluginId: changed(
            validationPlugin && toPluginId(validationPlugin),
          ),
        }),
        ...Object.fromEntries(
          OWN_SETTINGS[kind]
            .filter((key) => changes[key] !== undefined)
            // An empty text stands for none.
            .map((key) => [
              key,
              changed(changes[key] === "" ? null : changes[key]),
            ]),
        ),
      }),
    ],
  ]);
}

/**
 * openBIS refuses it while there are entities, also in the trash. What it would
 * not refuse: it deletes the property types for objects of this type only, with
 * the values that other types have of them.
 *
 * @throws OpenbisError `conflict` if there are such property types
 */
export async function sendEntityTypeDeletion(
  session: OpenbisSession,
  kind: TypeKind,
  code: string,
): Promise<void> {
  const limited =
    kind === "OBJECT" ? await fetchLimitedPropertyTypes(session, code) : [];
  if (limited.length > 0)
    throw new OpenbisError(
      "conflict",
      `openBIS would delete property types with it, which are only for objects of this type: ${limited.join(", ")}. Delete them first.`,
    );
  await callOpenbis(session, `delete${METHODS[kind].suffix}`, [
    [toTypeId(kind, code)],
    dto(typeDto(kind, "delete", "DeletionOptions"), {
      reason: DELETION_REASON,
    }),
  ]);
}

/**
 * What the user can do about a change of a type that openBIS refused.
 *
 * @throws The error itself if the user can do nothing about it
 */
export function toTypeFailure(error: unknown): TypeChangeFailure {
  if (!(error instanceof OpenbisError)) throw error;
  const { message } = error;
  if (
    /^((Property|Entity) type .*|Type group .*|Vocabulary )already exists/s.test(
      message,
    )
  )
    return { ok: false, fieldErrors: { code: "This code is taken already" } };
  if (/^(Property Type |Vocabulary )?'[^']*' is being used\./.test(message))
    return {
      ok: false,
      formError: "It is in use by now. Load the page again to see where.",
    };
  if (/ is referred from entities in the trash can\./.test(message))
    return {
      ok: false,
      formError:
        "Entities of this type are still in the trash. Delete them there for good first.",
    };
  if (/isn't a well formed XML document/.test(message))
    return {
      ok: false,
      fieldErrors: { schema: "This is not valid XML" },
    };
  if (/^The pattern '.*' is invalid/s.test(message))
    return {
      ok: false,
      fieldErrors: { mainDataSetPattern: "This is not a regular expression" },
    };
  const { formError } = toSaveFailure(error, {});
  return { ok: false, formError: formError ?? message };
}
