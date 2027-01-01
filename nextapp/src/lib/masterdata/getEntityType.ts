import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchEntityTypeDetails } from "@/lib/openbis/fetchTypeDefinitions";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getEntityTypeMock } from "./mockProvider";
import type { EntityTypeDetails, TypeKind } from "./model";

/** Get a type with its properties, or `null` if there is none. */
export const getEntityType = cache(
  async (kind: TypeKind, code: string): Promise<EntityTypeDetails | null> =>
    getOpenbisServer()
      ? runAsUser((session) => fetchEntityTypeDetails(session, kind, code))
      : getEntityTypeMock(kind, code),
);
