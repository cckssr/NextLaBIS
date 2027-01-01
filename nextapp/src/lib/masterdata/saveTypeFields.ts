import { runInSession } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { sendTypeFields } from "@/lib/openbis/sendTypeFields";
import { saveTypeFieldsMock } from "./mockProvider";
import type { SaveTypeFields } from "./typeFields";

/**
 * Save which properties a type has, in which order, and with which settings,
 * all or nothing. What would delete values or needs new ones comes back as a
 * question; openBIS has not changed anything then.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export const saveTypeFields: SaveTypeFields = (kind, typeCode, patch) =>
  getOpenbisServer()
    ? runInSession((session) => sendTypeFields(session, kind, typeCode, patch))
    : saveTypeFieldsMock(kind, typeCode, patch);
