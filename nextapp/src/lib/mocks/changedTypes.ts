/**
 * How the user changed the types in the app. Like `createdEntities`, it lives
 * in the memory of the server until it restarts.
 */
import type { TypeKind } from "@/lib/masterdata/model";
import type { EntityTypeSettings } from "@/lib/masterdata/typeSettings";
import type { VocabularyDetails } from "@/lib/masterdata/vocabulary";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
  RawPropertyValues,
} from "@/lib/properties/model";

interface TypeChange {
  assignments?: PropertyAssignment[];
  /** For the entities without a value of their own. */
  initialValues?: RawPropertyValues;
  settings?: Partial<EntityTypeSettings>;
  isDeleted?: boolean;
}

export type MockVocabulary = Omit<VocabularyDetails, "usedIn">;

interface Changes {
  types: Map<string, TypeChange>;
  created: { kind: TypeKind; code: string }[];
  /** Created or changed ones, and those that were removed from a type. */
  propertyTypes: Map<string, PropertyTypeDefinition>;
  /** Created or changed ones; `null` for deleted ones. */
  vocabularies: Map<string, MockVocabulary | null>;
  /** The term that took the place of a removed one, by vocabulary. */
  replacedTerms: Map<string, Record<string, string>>;
}

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockTypeChanges?: Changes;
};

const changes: Changes = (holder.mockTypeChanges ??= {
  types: new Map(),
  created: [],
  propertyTypes: new Map(),
  vocabularies: new Map(),
  replacedTerms: new Map(),
});

const keyOf = (kind: TypeKind, code: string) => `${kind}:${code}`;

const changeOf = (kind: TypeKind, code: string): TypeChange =>
  changes.types.get(keyOf(kind, code)) ?? {};

/** The mocks have terms without a vocabulary, so the property gives the code. */
export const mockVocabularyCode = ({
  code,
  vocabularyCode,
}: PropertyTypeDefinition) => vocabularyCode ?? code.replaceAll(".", "_");

/** The property type with new settings and terms; the same one if unchanged. */
function withPropertyChanges(
  original: PropertyTypeDefinition,
): PropertyTypeDefinition {
  const type = changes.propertyTypes.get(original.code) ?? original;
  if (type.dataType !== "CONTROLLEDVOCABULARY") return type;
  const vocabulary = changes.vocabularies.get(mockVocabularyCode(type));
  return vocabulary
    ? {
        ...type,
        vocabularyTerms: vocabulary.terms.map((term) => ({
          code: term.code,
          label: term.label || term.code,
          description: term.description || undefined,
          official: term.official,
        })),
      }
    : type;
}

/** The type with its new properties; the same one if nobody changed it. */
export function withTypeChanges<
  T extends { code: string; assignments: PropertyAssignment[] },
>(kind: TypeKind, type: T): T {
  const { assignments = type.assignments } = changeOf(kind, type.code);
  const isChanged = assignments.some(
    ({ propertyType }) => withPropertyChanges(propertyType) !== propertyType,
  );
  if (assignments === type.assignments && !isChanged) return type;
  return {
    ...type,
    assignments: assignments.map((assignment) => ({
      ...assignment,
      propertyType: withPropertyChanges(assignment.propertyType),
    })),
  };
}

/** Types that the user created, without the deleted ones. */
export const getCreatedTypes = (kind: TypeKind) =>
  changes.created
    .filter((type) => type.kind === kind)
    .map(({ code }) => ({ code, assignments: [], values: {} }));

/** Puts the settings of the user into a type, apart from its properties. */
export function withTypeSettings<
  T extends {
    code: string;
    description?: string;
    generatedCodePrefix?: string;
  },
>(kind: TypeKind, type: T): T {
  const { settings } = changeOf(kind, type.code);
  if (!settings) return type;
  const { description, generatedCodePrefix } = settings;
  return {
    ...type,
    ...(description !== undefined && {
      description: description || undefined,
    }),
    ...(generatedCodePrefix && { generatedCodePrefix }),
  };
}

/** All types of a kind, with the created ones and without the deleted ones. */
export const withAllTypeChanges = <
  T extends {
    code: string;
    assignments: PropertyAssignment[];
    description?: string;
    generatedCodePrefix?: string;
  },
>(
  kind: TypeKind,
  types: readonly T[],
): T[] =>
  types
    .filter(({ code }) => !changeOf(kind, code).isDeleted)
    .map((type) => withTypeChanges(kind, withTypeSettings(kind, type)));

/** Values that all entities of a type got when a property became mandatory. */
export const getInitialValues = (
  kind: TypeKind,
  code: string,
): RawPropertyValues => changeOf(kind, code).initialValues ?? {};

/** What the user set about a type. */
export const getMockTypeSettings = (kind: TypeKind, code: string) =>
  changeOf(kind, code).settings ?? {};

function change(kind: TypeKind, code: string, next: TypeChange) {
  changes.types.set(keyOf(kind, code), { ...changeOf(kind, code), ...next });
}

/** Replaces the properties of a type. */
export const setMockAssignments = (
  kind: TypeKind,
  code: string,
  assignments: PropertyAssignment[],
  initialValues: RawPropertyValues,
): void =>
  change(kind, code, {
    assignments,
    initialValues: { ...getInitialValues(kind, code), ...initialValues },
  });

export const setMockTypeSettings = (
  kind: TypeKind,
  code: string,
  settings: Partial<EntityTypeSettings>,
): void =>
  change(kind, code, {
    settings: { ...getMockTypeSettings(kind, code), ...settings },
  });

export function createMockType(
  kind: TypeKind,
  settings: EntityTypeSettings,
): void {
  const { code } = settings;
  changes.types.set(keyOf(kind, code), { settings });
  changes.created.push({ kind, code });
}

export function deleteMockType(kind: TypeKind, code: string): void {
  changes.created = changes.created.filter(
    (type) => type.kind !== kind || type.code !== code,
  );
  changes.types.set(keyOf(kind, code), { isDeleted: true });
}

/** Property types that exist even if no type has them. */
export const getMockPropertyTypes = (): PropertyTypeDefinition[] =>
  [...changes.propertyTypes.values()].map(withPropertyChanges);

export const setMockPropertyType = (type: PropertyTypeDefinition): void => {
  changes.propertyTypes.set(type.code, type);
};

/** Only for one that no type has. */
export const deleteMockPropertyType = (code: string): void => {
  changes.propertyTypes.delete(code);
};

/** Vocabularies that were created or changed; `null` for deleted ones. */
export const getChangedVocabularies = (): ReadonlyMap<
  string,
  MockVocabulary | null
> => changes.vocabularies;

export const setMockVocabulary = (
  code: string,
  vocabulary: MockVocabulary | null,
): void => {
  changes.vocabularies.set(code, vocabulary);
};

/** Entities with one of the terms have the other one from now on. */
export function replaceMockTerms(
  vocabularyCode: string,
  replacements: Record<string, string>,
): void {
  const before = changes.replacedTerms.get(vocabularyCode) ?? {};
  const moved = Object.entries(before).map(([from, to]) => [
    from,
    replacements[to] ?? to,
  ]);
  changes.replacedTerms.set(vocabularyCode, {
    ...Object.fromEntries(moved),
    ...replacements,
  });
}

/** The term an entity has now in the place of the one in the mocks. */
export const getMockTerm = (
  propertyType: PropertyTypeDefinition,
  term: string,
): string =>
  changes.replacedTerms.get(mockVocabularyCode(propertyType))?.[term] ?? term;
