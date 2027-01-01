/** Saves the properties of a type; see docs/modules/settings.md. */
import type { TypeKind } from "@/lib/masterdata/model";
import {
  areSameFields,
  findImpossibleValues,
  findNewlyMandatory,
  findQuestions,
  findReassigned,
  findRemoved,
  toTypeFields,
  TYPE_CHANGED_ERROR,
  UNIQUE_ERROR,
  type TypeField,
  type TypeFieldPatch,
  type TypeFieldResult,
} from "@/lib/masterdata/typeFields";
import type { PropertyAssignment } from "@/lib/properties/model";
import { fetchEntityTypeDto, toTypeId } from "./fetchEntityType";
import { countEntities, countEntitiesInTrash } from "./fetchTypeDefinitions";
import { getServerCapabilities } from "./getServerCapabilities";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toSaveFailure } from "./saveFailure";

type Refusal = Extract<TypeFieldResult, { ok: false }>;

const UPDATES: Record<TypeKind, { update: string; operation: string }> = {
  OBJECT: {
    update: "sample.update.SampleTypeUpdate",
    operation: "sample.update.UpdateSampleTypesOperation",
  },
  COLLECTION: {
    update: "experiment.update.ExperimentTypeUpdate",
    operation: "experiment.update.UpdateExperimentTypesOperation",
  },
  DATASET: {
    update: "dataset.update.DataSetTypeUpdate",
    operation: "dataset.update.UpdateDataSetTypesOperation",
  },
};

const toPropertyId = (code: string) =>
  dto("property.id.PropertyTypePermId", { permId: code });

/** One property of the new list. What nobody can edit here stays as it is. */
const toCreation = (
  field: TypeField,
  index: number,
  stored: PropertyAssignment | undefined,
  initialValue: string | undefined,
  isOpenbis7: boolean,
) =>
  dto("property.create.PropertyAssignmentCreation", {
    propertyTypeId: toPropertyId(field.code),
    ordinal: index + 1,
    section: field.section || null,
    mandatory: field.mandatory,
    showInEditView: field.showInEditView,
    showRawValueInForms: stored?.showRawValueInForms ?? false,
    pluginId: stored?.plugin
      ? dto("plugin.id.PluginPermId", { permId: stored.plugin.name })
      : null,
    initialValueForExistingEntities: initialValue ?? null,
    ...(isOpenbis7 && {
      unique: field.unique,
      pattern: field.pattern || null,
      patternType: field.patternType === "NONE" ? null : field.patternType,
      // openBIS refuses the list if this differs for one of its own.
      managedInternally: stored?.managedInternally ?? false,
      computedField: stored?.computedField ?? null,
    }),
  });

const toOperation = (
  kind: TypeKind,
  typeCode: string,
  actions: unknown[],
  force = false,
) =>
  dto(UPDATES[kind].operation, {
    updates: [
      dto(UPDATES[kind].update, {
        typeId: toTypeId(kind, typeCode),
        propertyAssignments: dto(
          "entitytype.update.PropertyAssignmentListUpdateValue",
          { actions, forceRemovingAssignments: force },
        ),
      }),
    ],
  });

interface ListOptions {
  /** What openBIS has now, by the code of the property. */
  stored: ReadonlyMap<string, PropertyAssignment>;
  /** Codes of the properties that were not mandatory before. */
  newlyMandatory: readonly string[];
  initialValues?: Record<string, string>;
  isOpenbis7: boolean;
}

/** Operations that give a type exactly these properties. */
export function toListOperations(
  kind: TypeKind,
  typeCode: string,
  fields: readonly TypeField[],
  { stored, newlyMandatory, initialValues = {}, isOpenbis7 }: ListOptions,
) {
  // openBIS 7.1 fails if a property gets both at once without a value for the
  // entities, even if there are none that need it.
  const needsTwoSteps = ({ code, pattern }: TypeField) =>
    pattern !== "" && newlyMandatory.includes(code) && !(code in initialValues);
  const toList = (list: readonly TypeField[]) =>
    toOperation(kind, typeCode, [
      dto("common.update.ListUpdateActionSet", {
        items: list.map((field, index) =>
          toCreation(
            field,
            index,
            stored.get(field.code),
            newlyMandatory.includes(field.code)
              ? initialValues[field.code]
              : undefined,
            isOpenbis7,
          ),
        ),
      }),
    ]);
  return [
    ...(fields.some(needsTwoSteps)
      ? [
          toList(
            fields.map((field) =>
              needsTwoSteps(field) ? { ...field, mandatory: false } : field,
            ),
          ),
        ]
      : []),
    toList(fields),
  ];
}

/** What the user can do about a list that openBIS refused. */
function toRefusal(error: unknown, patch: TypeFieldPatch): Refusal {
  if (!(error instanceof OpenbisError)) throw error;
  const { message } = error;

  // Not counted before: see `countValues`, or someone has just entered one.
  const used =
    /^Can not remove property type (\S+) from type .* because (\d+) /s.exec(
      message,
    );
  if (used && !findRemoved(patch).includes(used[1]))
    return { ok: false, fieldErrors: { [used[1]]: UNIQUE_ERROR } };
  if (used)
    return {
      ok: false,
      questions: {
        valuesToDelete: { [used[1]]: Number(used[2]) },
        missingValues: {},
      },
    };
  const incomplete =
    /^Cannot change assignment to mandatory\. .* will be used for (\d+) /s.exec(
      message,
    );
  if (incomplete)
    return {
      ok: false,
      questions: {
        valuesToDelete: {},
        missingValues: Object.fromEntries(
          findNewlyMandatory(patch)
            .filter((code) => !(code in patch.answers.initialValues))
            .map((code) => [code, Number(incomplete[1])]),
        ),
      },
    };

  const filledIn = Object.keys(patch.answers.initialValues);
  // openBIS says this about the type when it cannot change an entity.
  if (filledIn.length > 0 && /^\w+_TYPE is being used\. /.test(message)) {
    const text =
      "openBIS could not enter the value everywhere, because an entity without one is frozen. The property has to stay optional.";
    return filledIn.length === 1
      ? { ok: false, fieldErrors: { [filledIn[0]]: text } }
      : {
          ok: false,
          formError: `One of the new mandatory properties: ${text}`,
        };
  }

  // The database of openBIS 20.10 refuses it.
  if (/^ERROR: new row for relation "\w+_properties" violates/.test(message))
    return {
      ok: false,
      formError:
        "This openBIS cannot fill in an object for entities that exist. Fill in the property in each of them, then make it mandatory.",
    };

  const withNewPattern = patch.fields.filter(
    ({ code, pattern, patternType }) => {
      const old = patch.base.find((field) => field.code === code);
      return (
        pattern !== "" &&
        (pattern !== old?.pattern || patternType !== old.patternType)
      );
    },
  );
  const mismatch =
    /^Existing property '(.*)' does not match the new pattern!/s.exec(message);
  // The part that openBIS cannot read.
  const part = /^Wrong (?:range|value) format: '(.*)'/s.exec(message);
  if (mismatch || part || / near index \d+\n/.test(message)) {
    const text = mismatch
      ? `An entity has the value "${mismatch[1]}", which does not fit`
      : `openBIS cannot read it: ${message.split("\n")[0]}`;
    const candidates = withNewPattern.filter(
      ({ pattern }) =>
        mismatch ||
        (part ? pattern.includes(part[1]) : message.includes(pattern)),
    );
    return candidates.length === 1
      ? { ok: false, fieldErrors: { [candidates[0].code]: text } }
      : { ok: false, formError: `One of the new patterns: ${text}` };
  }

  const { formError, propertyErrors } = toSaveFailure(
    error,
    patch.answers.initialValues,
  ) as { formError?: string; propertyErrors?: Record<string, string> };
  return { ok: false, formError, fieldErrors: propertyErrors };
}

/**
 * Replaces the properties of a type, because openBIS cannot change one alone.
 * Only the removals that the user has confirmed are forced, in an operation of
 * their own; all run in one transaction.
 *
 * @throws OpenbisError `session` or `server`
 */
export async function sendTypeFields(
  session: OpenbisSession,
  kind: TypeKind,
  typeCode: string,
  patch: TypeFieldPatch,
): Promise<TypeFieldResult> {
  const [found, entityCount, { majorVersion }] = await Promise.all([
    fetchEntityTypeDto(session, kind, typeCode),
    countEntities(session, kind, typeCode),
    getServerCapabilities(session),
  ]);
  if (!found)
    return { ok: false, formError: "There is no such type any more." };
  const stored = new Map(
    found.assignments.map((a) => [a.propertyType.code, a]),
  );
  // openBIS has no version of a type: saving would undo what others did.
  if (!areSameFields(toTypeFields(found.assignments), patch.base))
    return { ok: false, formError: TYPE_CHANGED_ERROR };

  const countValues = (code: string) => {
    const propertyType = stored.get(code)?.propertyType;
    // No search of openBIS finds what has a value of these.
    return propertyType?.dataType.startsWith("ARRAY_")
      ? null
      : countEntities(session, kind, typeCode, propertyType);
  };

  // openBIS 7 ignores this change without an error. It has to remove the
  // property first, which would delete the values.
  const withNewUnique = findReassigned(patch);
  const usedCounts = await Promise.all(withNewUnique.map(countValues));
  const fieldErrors = Object.fromEntries(
    withNewUnique
      .filter((_, index) => (usedCounts[index] ?? 0) > 0)
      .map((code) => [code, UNIQUE_ERROR]),
  );
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  const questions = await findQuestions(patch, entityCount, countValues, () =>
    countEntitiesInTrash(session, kind, typeCode),
  );
  if (questions) {
    const impossible = findImpossibleValues(patch, questions);
    return Object.keys(impossible).length > 0
      ? { ok: false, fieldErrors: impossible }
      : { ok: false, questions };
  }

  const { initialValues, deleteValuesOf } = patch.answers;
  const typeId = toTypeId(kind, typeCode);
  const toRemoval = (codes: string[], force: boolean) =>
    codes.length > 0
      ? [
          toOperation(
            kind,
            typeCode,
            [
              dto("common.update.ListUpdateActionRemove", {
                items: codes.map((code) =>
                  dto("property.id.PropertyAssignmentPermId", {
                    entityTypeId: typeId,
                    propertyTypeId: toPropertyId(code),
                  }),
                ),
              }),
            ],
            force,
          ),
        ]
      : [];
  const confirmed = findRemoved(patch).filter((code) =>
    deleteValuesOf.includes(code),
  );
  try {
    await callOpenbis(session, "executeOperations", [
      [
        ...toRemoval(confirmed, true),
        ...toRemoval(withNewUnique, false),
        ...toListOperations(kind, typeCode, patch.fields, {
          stored,
          newlyMandatory: findNewlyMandatory(patch),
          initialValues,
          isOpenbis7: majorVersion === 7,
        }),
      ],
      dto("operation.SynchronousOperationExecutionOptions"),
    ]);
    return { ok: true };
  } catch (error) {
    return toRefusal(error, patch);
  }
}
