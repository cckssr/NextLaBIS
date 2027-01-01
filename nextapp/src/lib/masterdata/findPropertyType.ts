import { runInSession } from "@/lib/auth/getSession";
import { fetchPropertyType } from "@/lib/openbis/fetchTypeDefinitions";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import { getPropertyTypeMock } from "./mockProvider";

/**
 * Find a property type for the browser, or `null` if there is none.
 *
 * @throws OpenbisError
 */
export const findPropertyType = async (
  code: string,
): Promise<PropertyTypeDefinition | null> =>
  getOpenbisServer()
    ? runInSession((session) => fetchPropertyType(session, code))
    : (getPropertyTypeMock(code)?.propertyType ?? null);
