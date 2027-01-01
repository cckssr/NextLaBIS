import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchPropertyTypeDetails } from "@/lib/openbis/fetchTypeDefinitions";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getPropertyTypeMock } from "./mockProvider";
import type { PropertyTypeDetails } from "./model";

/** Get a property type with the types that have it, or `null`. */
export const getPropertyType = cache(
  async (code: string): Promise<PropertyTypeDetails | null> =>
    getOpenbisServer()
      ? runAsUser((session) => fetchPropertyTypeDetails(session, code))
      : getPropertyTypeMock(code),
);
