/** Changing the properties of a type; see docs/modules/settings.md. */
import { groupBySection } from "@/lib/properties/form/formSections";
import type {
  PropertyAssignment,
  PropertyPatternType,
} from "@/lib/properties/model";
import type { TypeKind } from "./model";

/** What an administrator can set for a property of a type. */
export interface TypeField {
  /** Of the property type. */
  code: string;
  /** Empty without one. */
  section: string;
  mandatory: boolean;
  showInEditView: boolean;
  /** This and the pattern exist from openBIS 7 on. */
  unique: boolean;
  /** Empty without one. */
  pattern: string;
  patternType: PropertyPatternType;
}

/** What a change means for entities that exist, answered by the user. */
export interface TypeFieldAnswers {
  /** Value for the entities without one, by the code of the property. */
  initialValues: Record<string, string>;
  /** Codes of the removed properties whose values may be deleted for good. */
  deleteValuesOf: string[];
}

export interface TypeFieldPatch {
  /** The properties as they were when the user started. */
  base: TypeField[];
  /** All properties in their new order. */
  fields: TypeField[];
  answers: TypeFieldAnswers;
}

/** What the user has to decide first; the numbers are those of entities. */
export interface TypeFieldQuestions {
  /** How many have a value of a property that is removed. */
  valuesToDelete: Record<string, number>;
  /** How many have no value of a property that becomes mandatory. */
  missingValues: Record<string, number>;
}

export type TypeFieldResult =
  | { ok: true }
  | {
      ok: false;
      formError?: string;
      /** By the code of the property. */
      fieldErrors?: Record<string, string>;
      questions?: TypeFieldQuestions;
      /** Leads to the entry in the log of the server. */
      errorCode?: string;
    };

/** Saves the properties of a type. */
export type SaveTypeFields = (
  kind: TypeKind,
  typeCode: string,
  patch: TypeFieldPatch,
) => Promise<TypeFieldResult>;

export const NO_ANSWERS: TypeFieldAnswers = {
  initialValues: {},
  deleteValuesOf: [],
};

export const TYPE_CHANGED_ERROR =
  "Someone else has changed the properties of this type in the meantime. Load the page again to see them; your changes are lost then.";

export const UNIQUE_ERROR =
  "openBIS can change “Unique” only while no value is entered";

/** The properties in the order in which forms show them. */
export const toTypeFields = (
  assignments: readonly PropertyAssignment[],
): TypeField[] =>
  groupBySection(assignments).flatMap(({ title, assignments: group }) =>
    group.map(
      ({
        propertyType,
        mandatory,
        showInEditView,
        unique = false,
        pattern,
        patternType = "NONE",
      }) => ({
        code: propertyType.code,
        section: title ?? "",
        mandatory,
        showInEditView,
        unique,
        pattern: patternType === "NONE" ? "" : (pattern ?? ""),
        patternType,
      }),
    ),
  );

const SETTINGS = [
  "section",
  "mandatory",
  "showInEditView",
  "unique",
  "pattern",
  "patternType",
] as const satisfies (keyof TypeField)[];

const isSameField = (a: TypeField, b: TypeField) =>
  a.code === b.code && SETTINGS.every((key) => a[key] === b[key]);

export const areSameFields = (
  a: readonly TypeField[],
  b: readonly TypeField[],
) =>
  a.length === b.length &&
  a.every((field, index) => isSameField(field, b[index]));

/** Codes of the properties that the patch removes. */
export const findRemoved = ({ base, fields }: TypeFieldPatch): string[] =>
  base
    .map(({ code }) => code)
    .filter((code) => !fields.some((field) => field.code === code));

/** Codes of the properties that every entity needs from now on. */
export const findNewlyMandatory = ({ base, fields }: TypeFieldPatch) =>
  fields
    .filter(
      ({ code, mandatory }) =>
        mandatory && !base.find((field) => field.code === code)?.mandatory,
    )
    .map(({ code }) => code);

/**
 * What is still to be decided before the patch can be saved.
 *
 * @param countValues How many entities have a value of a property;
 *   `null` if that is not known, so that saving has to show it
 * @returns `null` if nothing is
 */
export async function findQuestions(
  patch: TypeFieldPatch,
  entityCount: number,
  countValues: (code: string) => number | null | Promise<number | null>,
): Promise<TypeFieldQuestions | null> {
  const { initialValues, deleteValuesOf } = patch.answers;
  const known = new Set(patch.base.map(({ code }) => code));
  const count = async (codes: string[], toNumber: (values: number) => number) =>
    Object.fromEntries(
      (
        await Promise.all(
          codes.map(async (code) => {
            const values = known.has(code) ? await countValues(code) : 0;
            return [code, values === null ? 0 : toNumber(values)] as const;
          }),
        )
      ).filter(([, number]) => number > 0),
    );
  const [valuesToDelete, missingValues] = await Promise.all([
    count(
      findRemoved(patch).filter((code) => !deleteValuesOf.includes(code)),
      (values) => values,
    ),
    count(
      findNewlyMandatory(patch).filter((code) => !(code in initialValues)),
      (values) => entityCount - values,
    ),
  ]);
  return Object.keys({ ...valuesToDelete, ...missingValues }).length > 0
    ? { valuesToDelete, missingValues }
    : null;
}
