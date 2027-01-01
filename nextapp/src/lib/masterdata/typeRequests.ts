/** What the pages about types ask the server for from the browser. */
import { SESSION_ENDED } from "@/lib/entities/entityRequests";
import { readErrorCode } from "@/lib/logging/errorCode";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import type { SaveTypeFields } from "./typeFields";
import { PROPERTY_TYPES_HREF, typeHref } from "./typeHref";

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
  const response = await fetch(
    `${toRoute(PROPERTY_TYPES_HREF, "/api")}/${encodeURIComponent(code)}`,
  );
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};
