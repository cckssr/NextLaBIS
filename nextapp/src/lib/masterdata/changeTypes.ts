/**
 * Creating, changing, and deleting types and property types. Only an
 * administrator of the server may do it, which openBIS checks. Without an
 * openBIS server, it lasts until the server restarts.
 *
 * Every function throws an `OpenbisError` `session` or `server`; what the user
 * can do something about is in the result.
 */
import { runInSession } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { OpenbisSession } from "@/lib/openbis/rpc";
import {
  sendEntityTypeChanges,
  sendEntityTypeDeletion,
  sendNewEntityType,
  sendNewPropertyType,
  sendPropertyTypeChanges,
  sendPropertyTypeDeletion,
  toTypeFailure,
} from "@/lib/openbis/sendTypeSettings";
import {
  changeEntityTypeMock,
  changePropertyTypeMock,
  createEntityTypeMock,
  createPropertyTypeMock,
  deleteEntityTypeMock,
  deletePropertyTypeMock,
} from "./mockProvider";
import type { TypeKind } from "./model";
import {
  checkEntityType,
  checkPropertyType,
  cleanEntityType,
  cleanPropertyType,
  type EntityTypeSettings,
  type PropertyTypeSettings,
  type SettingErrors,
  type TypeChangeResult,
} from "./typeSettings";

async function run(
  code: string,
  send: (session: OpenbisSession) => Promise<void>,
  mock: () => TypeChangeResult,
): Promise<TypeChangeResult> {
  if (!getOpenbisServer()) return mock();
  try {
    await runInSession(send);
    return { ok: true, code };
  } catch (error) {
    return toTypeFailure(error);
  }
}

const hasErrors = (errors: SettingErrors<object>) =>
  Object.keys(errors).length > 0;

export async function createPropertyType(
  input: PropertyTypeSettings,
): Promise<TypeChangeResult> {
  const settings = cleanPropertyType(input);
  const fieldErrors = checkPropertyType(settings);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return run(
    settings.code,
    (session) => sendNewPropertyType(session, settings),
    () => createPropertyTypeMock(settings),
  );
}

export const changePropertyType = (
  code: string,
  changes: Partial<PropertyTypeSettings>,
) =>
  run(
    code,
    (session) => sendPropertyTypeChanges(session, code, changes),
    () => changePropertyTypeMock(code, changes),
  );

export const deletePropertyType = (code: string) =>
  run(
    code,
    (session) => sendPropertyTypeDeletion(session, code),
    () => deletePropertyTypeMock(code),
  );

/** @param copyOf Code of a type whose properties the new one gets */
export async function createEntityType(
  kind: TypeKind,
  input: EntityTypeSettings,
  copyOf?: string,
): Promise<TypeChangeResult> {
  const settings = cleanEntityType(input);
  const fieldErrors = checkEntityType(kind, settings);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return run(
    settings.code,
    (session) => sendNewEntityType(session, kind, settings, copyOf),
    () => createEntityTypeMock(kind, settings, copyOf),
  );
}

export const changeEntityType = (
  kind: TypeKind,
  code: string,
  changes: Partial<EntityTypeSettings>,
) =>
  run(
    code,
    (session) => sendEntityTypeChanges(session, kind, code, changes),
    () => changeEntityTypeMock(kind, code, changes),
  );

export const deleteEntityType = (kind: TypeKind, code: string) =>
  run(
    code,
    (session) => sendEntityTypeDeletion(session, kind, code),
    () => deleteEntityTypeMock(kind, code),
  );
