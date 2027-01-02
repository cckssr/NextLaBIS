/** What the pages about types ask the server for from the browser. */
import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { readErrorCode } from "@/lib/logging/errorCode";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import type { TypeKind } from "./model";
import type {
  MembershipChange,
  TypeGroupChange,
  TypeGroupSettings,
} from "./typeGroups";
import type { SaveTypeFields } from "./typeFields";
import {
  PROPERTY_TYPES_HREF,
  propertyTypeHref,
  typeHref,
  typeListHref,
  VOCABULARIES_HREF,
  vocabularyHref,
} from "./typeHref";
import type { SaveTerms, TermSettings, VocabularySettings } from "./vocabulary";
import type {
  EntityTypeSettings,
  PropertyTypeSettings,
  TypeChangeFailure,
  TypeChangeResult,
  TypeChoices,
} from "./typeSettings";

/** Below the routes, types have the same paths as their pages. */
const toRoute = (pageHref: string, root: string) =>
  root + pageHref.slice("/settings".length);

/**
 * Asks the server to save the properties of a type.
 *
 * @throws If the server did not answer
 */
export const requestTypeFields: SaveTypeFields = async (kind, code, patch) => {
  const response = await fetch(toRoute(typeHref(kind, code), "/api/types"), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  // The login page must not replace the unsaved changes.
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok)
    return {
      ok: false,
      formError: "The server could not save the changes.",
      errorCode: readErrorCode(response),
    };
  return response.json();
};

/** Loads a property type with its terms. */
export type LoadPropertyType = (
  code: string,
) => Promise<PropertyTypeDefinition | null>;

/** @throws If the server did not answer, or not with a property type */
export const requestPropertyType: LoadPropertyType = async (code) => {
  const response = await fetch(toRoute(propertyTypeHref(code), "/api"));
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};

/** @throws If the server did not answer, or not with the choices */
export const requestTypeChoices = async (): Promise<TypeChoices> => {
  const response = await fetch("/api/type-choices");
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};

/** @throws If the server did not answer */
async function send<Result = TypeChangeResult>(
  method: "POST" | "PATCH" | "DELETE",
  route: string,
  body?: unknown,
): Promise<Result | TypeChangeFailure> {
  const response = await fetch(route, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok)
    return {
      ok: false,
      formError: "The server could not save the change.",
      errorCode: readErrorCode(response),
    };
  return response.json();
}

export const requestNewPropertyType = (settings: PropertyTypeSettings) =>
  send("POST", toRoute(PROPERTY_TYPES_HREF, "/api"), settings);

export const requestPropertyTypeChange = (
  code: string,
  changes: Partial<PropertyTypeSettings>,
) => send("PATCH", toRoute(propertyTypeHref(code), "/api"), changes);

export const requestPropertyTypeDeletion = (code: string) =>
  send("DELETE", toRoute(propertyTypeHref(code), "/api"));

/** @param copyOf Code of a type whose properties the new one gets */
export const requestNewEntityType = (
  kind: TypeKind,
  settings: EntityTypeSettings,
  copyOf?: string,
) =>
  send("POST", toRoute(typeListHref(kind), "/api/types"), {
    settings,
    copyOf,
  });

export const requestEntityTypeChange = (
  kind: TypeKind,
  code: string,
  changes: Partial<EntityTypeSettings>,
) =>
  send(
    "PATCH",
    `${toRoute(typeHref(kind, code), "/api/types")}/settings`,
    changes,
  );

export const requestEntityTypeDeletion = (kind: TypeKind, code: string) =>
  send("DELETE", toRoute(typeHref(kind, code), "/api/types"));

export const requestNewVocabulary = (
  settings: VocabularySettings,
  terms: TermSettings[] = [],
) => send("POST", toRoute(VOCABULARIES_HREF, "/api"), { settings, terms });

export const requestVocabularyChange = (settings: VocabularySettings) =>
  send(
    "PATCH",
    `${toRoute(vocabularyHref(settings.code), "/api")}/settings`,
    settings,
  );

export const requestVocabularyDeletion = (code: string) =>
  send("DELETE", toRoute(vocabularyHref(code), "/api"));

/** Asks the server to save the terms of a vocabulary. */
export const requestTerms: SaveTerms = (code, patch) =>
  send("PATCH", toRoute(vocabularyHref(code), "/api"), patch);

const typeGroupRoute = (code: string) =>
  `/api/type-groups/${encodeURIComponent(code)}`;

export const requestNewTypeGroup = (settings: TypeGroupSettings) =>
  send("POST", "/api/type-groups", settings);

export const requestTypeGroupChange = (code: string, change: TypeGroupChange) =>
  send("PATCH", typeGroupRoute(code), change);

export const requestTypeGroupDeletion = (code: string) =>
  send("DELETE", typeGroupRoute(code));

/** Puts an object type into groups, or takes it out. */
export const requestGroupsOfType = (
  typeCode: string,
  change: MembershipChange,
) =>
  send(
    "PATCH",
    `${toRoute(typeHref("OBJECT", typeCode), "/api/types")}/groups`,
    change,
  );
