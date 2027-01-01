/**
 * How the user changed the types in the app. Like `createdEntities`, it lives
 * in the memory of the server until it restarts.
 */
import type { TypeKind } from "@/lib/masterdata/model";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";

interface TypeChange {
  assignments: PropertyAssignment[];
  /** For the entities without a value of their own. */
  initialValues: RawPropertyValues;
}

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockTypeChanges?: Map<string, TypeChange>;
};

const changes = (holder.mockTypeChanges ??= new Map<string, TypeChange>());

const keyOf = (kind: TypeKind, code: string) => `${kind}:${code}`;

/** The type with its new properties; the same one if nobody changed it. */
export function withTypeChanges<
  T extends { code: string; assignments: PropertyAssignment[] },
>(kind: TypeKind, type: T): T {
  const change = changes.get(keyOf(kind, type.code));
  return change ? { ...type, assignments: change.assignments } : type;
}

/** Values that all entities of a type got when a property became mandatory. */
export const getInitialValues = (
  kind: TypeKind,
  code: string,
): RawPropertyValues => changes.get(keyOf(kind, code))?.initialValues ?? {};

/** Replaces the properties of a type. */
export function setMockAssignments(
  kind: TypeKind,
  code: string,
  assignments: PropertyAssignment[],
  initialValues: RawPropertyValues,
): void {
  changes.set(keyOf(kind, code), {
    assignments,
    initialValues: { ...getInitialValues(kind, code), ...initialValues },
  });
}
