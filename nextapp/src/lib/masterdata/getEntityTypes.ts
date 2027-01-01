import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchEntityTypeList } from "@/lib/openbis/fetchTypeDefinitions";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getEntityTypesMock } from "./mockProvider";
import type { EntityTypeSummary, TypeKind } from "./model";

/** Get all types of a kind. */
export const getEntityTypes = cache(
  async (kind: TypeKind): Promise<EntityTypeSummary[]> =>
    getOpenbisServer()
      ? runAsUser((session) => fetchEntityTypeList(session, kind))
      : getEntityTypesMock(kind),
);
