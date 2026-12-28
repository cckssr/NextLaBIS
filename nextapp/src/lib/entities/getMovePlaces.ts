import { runInSession } from "@/lib/auth/getSession";
import { fetchMovePlaces } from "@/lib/openbis/fetchMovePlaces";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { LoadMovePlaces } from "./entityActions";
import { getMovePlacesMock } from "./movesAndDeletionsMock";

/**
 * Loads where the user can move an entity of a kind: spaces for a project,
 * projects for a collection, and both projects and collections for an object.
 * Left out is what is frozen for it.
 */
export const getMovePlaces: LoadMovePlaces = async (kind) =>
  getOpenbisServer()
    ? runInSession((session) => fetchMovePlaces(session, kind))
    : getMovePlacesMock(kind);
