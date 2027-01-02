/**
 * Creating, changing, and deleting types, property types, and vocabularies. Only an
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
  changeVocabularyMock,
  createVocabularyMock,
  deleteVocabularyMock,
} from "./mockProvider";
import type { TypeKind } from "./model";
import {
  sendNewVocabulary,
  sendVocabularyDeletion,
  sendVocabularySettings,
} from "@/lib/openbis/vocabularies";
import {
  checkVocabulary,
  cleanVocabulary,
  findTermErrors,
  type TermSettings,
  type VocabularySettings,
} from "./vocabulary";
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

/** Sends a change of the types, or makes it in the mock data. */
export async function runTypeChange(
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
  return runTypeChange(
    settings.code,
    (session) => sendNewPropertyType(session, settings),
    () => createPropertyTypeMock(settings),
  );
}

export const changePropertyType = (
  code: string,
  changes: Partial<PropertyTypeSettings>,
) =>
  runTypeChange(
    code,
    (session) => sendPropertyTypeChanges(session, code, changes),
    () => changePropertyTypeMock(code, changes),
  );

export const deletePropertyType = (code: string) =>
  runTypeChange(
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
  return runTypeChange(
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
  runTypeChange(
    code,
    (session) => sendEntityTypeChanges(session, kind, code, changes),
    () => changeEntityTypeMock(kind, code, changes),
  );

export const deleteEntityType = (kind: TypeKind, code: string) =>
  runTypeChange(
    code,
    (session) => sendEntityTypeDeletion(session, kind, code),
    () => deleteEntityTypeMock(kind, code),
  );

/** Checks the settings before they are sent. */
async function sendVocabulary(
  input: VocabularySettings,
  send: typeof sendVocabularySettings,
  mock: typeof changeVocabularyMock,
): Promise<TypeChangeResult> {
  const settings = cleanVocabulary(input);
  const fieldErrors = checkVocabulary(settings);
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return runTypeChange(
    settings.code,
    (session) => send(session, settings),
    () => mock(settings),
  );
}

export async function createVocabulary(
  settings: VocabularySettings,
  terms: TermSettings[],
): Promise<TypeChangeResult> {
  if (findTermErrors(terms).some(hasErrors))
    return { ok: false, formError: "openBIS cannot store one of the terms." };
  return sendVocabulary(
    settings,
    (session, cleaned) => sendNewVocabulary(session, cleaned, terms),
    (cleaned) => createVocabularyMock(cleaned, terms),
  );
}

export const changeVocabulary = (settings: VocabularySettings) =>
  sendVocabulary(settings, sendVocabularySettings, changeVocabularyMock);

export const deleteVocabulary = (code: string) =>
  runTypeChange(
    code,
    (session) => sendVocabularyDeletion(session, code),
    () => deleteVocabularyMock(code),
  );
