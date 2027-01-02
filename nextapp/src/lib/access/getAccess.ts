import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { fetchServerAccess, fetchSpaceAccess } from "@/lib/openbis/access";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getServerAccessMock, getSpaceAccessMock } from "./mockProvider";
import type { ServerAccess, SpaceAccess } from "./model";

/** Get all users, groups, and roles that the user may see, once per request. */
export const getServerAccess = cache(async (): Promise<ServerAccess> =>
  getOpenbisServer() ? runAsUser(fetchServerAccess) : getServerAccessMock(),
);

/** Get who has access to a space; `null` if the user may not see it. */
export const getSpaceAccess = async (
  spaceCode: string,
): Promise<SpaceAccess | null> =>
  getOpenbisServer()
    ? runAsUser((session) => fetchSpaceAccess(session, spaceCode))
    : getSpaceAccessMock(spaceCode);
