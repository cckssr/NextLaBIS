/** What the mock providers for new objects, collections, and projects share. */
import type { EntityPlace, EntityTypeOption } from "@/lib/entities/newEntity";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";
import {
  codeFromFieldKey,
  findMissingMandatory,
  toFormState,
} from "@/lib/properties/form/formValues";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { getMockProperties, withMockName } from "./mockEntityProperties";

/** The place as the form offers it. */
export function toPlace(
  place: OpenbisSpace | OpenbisProject | OpenbisCollection | OpenbisObject,
): EntityPlace {
  const { kind, permId, code } = place;
  return {
    kind,
    permId,
    code,
    identifier: place.kind === "SPACE" ? null : place.identifier,
    name:
      place.kind === "COLLECTION" || place.kind === "OBJECT"
        ? withMockName(place).name
        : null,
  };
}

/** @param usedCodes Type of every entity the place has */
export function toTypeOption(
  type: {
    code: string;
    description?: string;
    assignments: PropertyAssignment[];
  },
  usedCodes: readonly string[],
  isDefault: boolean,
): EntityTypeOption {
  const { code, description, assignments } = type;
  return {
    code,
    description,
    properties: assignments.map(({ propertyType: { code, label } }) => ({
      code,
      label,
    })),
    usedInPlace: usedCodes.filter((used) => used === code).length,
    isDefault,
  };
}

/**
 * Missing and repeated values, by property code.
 *
 * @param others Entities of the same type, for values that have to be unique
 */
export function findPropertyErrors(
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
  others: readonly (OpenbisObject | OpenbisCollection | OpenbisDataset)[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  const state = toFormState(assignments, properties);
  for (const key of findMissingMandatory(assignments, state)) {
    errors[codeFromFieldKey(key)] = "Required";
  }
  for (const { propertyType, unique } of assignments) {
    const value = properties[propertyType.code];
    if (!unique || isEmptyRawValue(value)) continue;
    const other = others.find(
      (entity) =>
        getMockProperties(entity).properties[propertyType.code] === value,
    );
    if (other) {
      errors[propertyType.code] =
        `Has to be unique, but ${other.code} has the same value`;
    }
  }
  return errors;
}
