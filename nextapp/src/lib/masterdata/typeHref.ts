import type { TypeKind } from "./model";

const TYPE_SEGMENT: Record<TypeKind, string> = {
  OBJECT: "object-types",
  COLLECTION: "collection-types",
  DATASET: "dataset-types",
};

/** Most used first. */
export const TYPE_KINDS: readonly TypeKind[] = [
  "OBJECT",
  "COLLECTION",
  "DATASET",
];

/** List of all types of a kind, matching `src/app/(app)/(misc)/settings`. */
export const typeListHref = (kind: TypeKind) =>
  `/settings/${TYPE_SEGMENT[kind]}`;

export const typeHref = (kind: TypeKind, code: string) =>
  `${typeListHref(kind)}/${encodeURIComponent(code)}`;

/** List of all groups; no type can have this code, as codes are in upper case. */
export const TYPE_GROUPS_HREF = `${typeListHref("OBJECT")}/groups`;

/** The object types in a group. */
export const typesOfGroupHref = (code: string) =>
  `${typeListHref("OBJECT")}?${new URLSearchParams({ group: code })}`;

/** Where an administrator edits the fields of a type. */
export const editTypeFieldsHref = (kind: TypeKind, code: string) =>
  `${typeHref(kind, code)}/edit`;

/** The kind of a segment such as `object-types`, or `null` if there is none. */
export const parseTypeKind = (segment: string) =>
  TYPE_KINDS.find((kind) => TYPE_SEGMENT[kind] === segment) ?? null;

export const VOCABULARIES_HREF = "/settings/vocabularies";

export const vocabularyHref = (code: string) =>
  `${VOCABULARIES_HREF}/${encodeURIComponent(code)}`;

/** Where an administrator edits the terms. */
export const editTermsHref = (code: string) => `${vocabularyHref(code)}/edit`;

export const PROPERTY_TYPES_HREF = "/settings/property-types";

export const propertyTypeHref = (code: string) =>
  `${PROPERTY_TYPES_HREF}/${encodeURIComponent(code)}`;
