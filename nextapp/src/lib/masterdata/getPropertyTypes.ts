import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchPropertyTypeList } from "@/lib/openbis/fetchTypeDefinitions";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getPropertyTypesMock } from "./mockProvider";
import type { PropertyTypeSummary } from "./model";

/** Get all property types of the server. */
export const getPropertyTypes = cache(
  async (): Promise<PropertyTypeSummary[]> =>
    getOpenbisServer()
      ? runAsUser((session) => fetchPropertyTypeList(session))
      : getPropertyTypesMock(),
);
