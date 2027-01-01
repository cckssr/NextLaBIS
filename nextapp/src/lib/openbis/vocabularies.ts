/** Reads and changes vocabularies with their terms. */
import {
  areSameTerms,
  findRemovedTerms,
  planTermMoves,
  VOCABULARY_CHANGED_ERROR,
  type TermPatch,
  type TermPatchResult,
  type TermSettings,
  type VocabularyDetails,
  type VocabularySettings,
  type VocabularySummary,
} from "@/lib/masterdata/vocabulary";
import { TYPE_KINDS } from "@/lib/masterdata/typeHref";
import type {
  PropertyTypeDto,
  Ref,
  SearchResultDto,
  VocabularyDto,
} from "./dto";
import { createDtoReader } from "./dtoReader";
import { countMatches } from "./fetchTypeDefinitions";
import { PERSON } from "./fetchOptions";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { withPropertyText } from "./searchCriteria";
import { KIND_CRITERIA } from "./searchFilterCriteria";
import { toSaveFailure } from "./saveFailure";
import { toPerson } from "./toModel";

const DELETION_REASON = "Deleted in NextLaBIS";

const toId = (code: string) =>
  dto("vocabulary.id.VocabularyPermId", { permId: code });

const withTerms = (more: Record<string, unknown> = {}) =>
  dto("vocabulary.fetchoptions.VocabularyFetchOptions", {
    terms: dto("vocabulary.fetchoptions.VocabularyTermFetchOptions", more),
  });

/** Loads the property types that have a vocabulary, by its code. */
async function fetchUsage(session: OpenbisSession) {
  const result = await callOpenbis<SearchResultDto<PropertyTypeDto>>(
    session,
    "searchPropertyTypes",
    [
      dto("property.search.PropertyTypeSearchCriteria"),
      dto("property.fetchoptions.PropertyTypeFetchOptions", {
        vocabulary: dto("vocabulary.fetchoptions.VocabularyFetchOptions"),
      }),
    ],
  );
  const reader = createDtoReader(result);
  const usage = new Map<string, VocabularyDetails["usedIn"]>();
  for (const ref of result.objects) {
    const { code, label, vocabulary } = reader.read(ref);
    if (!vocabulary) continue;
    const vocabularyCode = reader.read(vocabulary).code;
    const usedIn = usage.get(vocabularyCode) ?? [];
    usedIn.push({ code, label, dataType: "CONTROLLEDVOCABULARY" });
    usage.set(vocabularyCode, usedIn);
  }
  return usage;
}

export async function fetchVocabularyList(
  session: OpenbisSession,
): Promise<VocabularySummary[]> {
  const [result, usage] = await Promise.all([
    callOpenbis<SearchResultDto<VocabularyDto>>(session, "searchVocabularies", [
      dto("vocabulary.search.VocabularySearchCriteria"),
      withTerms(),
    ]),
    fetchUsage(session),
  ]);
  const reader = createDtoReader(result);
  return result.objects
    .map((ref) => {
      const { code, description, terms, managedInternally } = reader.read(ref);
      return {
        code,
        description: description || undefined,
        termCount: terms?.length ?? 0,
        isInternal: managedInternally,
        usageCount: usage.get(code)?.length ?? 0,
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}

/** The vocabulary, and whether no two terms have the same place. */
async function load(session: OpenbisSession, code: string) {
  const result = await callOpenbis<Record<string, Ref<VocabularyDto>>>(
    session,
    "getVocabularies",
    [[toId(code)], withTerms({ registrator: PERSON })],
  );
  const [ref] = Object.values(result);
  if (!ref) return null;
  const reader = createDtoReader(result);
  const vocabulary = reader.read(ref);
  const isInternal = vocabulary.managedInternally;
  const terms = (vocabulary.terms ?? [])
    .map((term) => reader.read(term))
    .sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0));
  return {
    settings: {
      code: vocabulary.code,
      description: vocabulary.description ?? "",
      urlTemplate: vocabulary.urlTemplate ?? "",
    },
    isInternal,
    // A vocabulary made with its terms at once has them all in place 1 on 20.10.
    hasOrder:
      new Set(terms.map(({ ordinal }) => ordinal)).size === terms.length,
    terms: terms.map((term) => ({
      code: term.code,
      label: term.label ?? "",
      description: term.description ?? "",
      official: term.official,
      added: {
        by: toPerson(reader, term.registrator ?? null),
        at: new Date(term.registrationDate),
      },
      isInternal:
        isInternal &&
        (term.managedInternally === true ||
          (term.registrator != null &&
            reader.read(term.registrator).userId === "system")),
    })),
  };
}

/** @returns `null` if there is no such vocabulary */
export async function fetchVocabulary(
  session: OpenbisSession,
  code: string,
): Promise<VocabularyDetails | null> {
  const [found, usage] = await Promise.all([
    load(session, code),
    fetchUsage(session),
  ]);
  if (!found) return null;
  const { settings, isInternal, terms } = found;
  return {
    ...settings,
    isInternal,
    terms,
    usedIn: usage.get(settings.code) ?? [],
  };
}

/**
 * Each term is an operation of its own: openBIS 20.10 gives all terms of one
 * operation the same place.
 */
const toTermCreations = (
  vocabularyCode: string,
  terms: readonly TermSettings[],
) =>
  terms.map(({ code, label, description, official }) =>
    dto("vocabulary.create.CreateVocabularyTermsOperation", {
      creations: [
        dto("vocabulary.create.VocabularyTermCreation", {
          vocabularyId: toId(vocabularyCode),
          code,
          label: label || null,
          description: description || null,
          official,
        }),
      ],
    }),
  );

/** All operations or none, one after the other. */
const execute = (session: OpenbisSession, operations: unknown[]) =>
  callOpenbis(session, "executeOperations", [
    operations,
    dto("operation.SynchronousOperationExecutionOptions", {
      executeInOrder: true,
    }),
  ]);

export async function sendNewVocabulary(
  session: OpenbisSession,
  { code, description, urlTemplate }: VocabularySettings,
  terms: readonly TermSettings[] = [],
): Promise<void> {
  await execute(session, [
    dto("vocabulary.create.CreateVocabulariesOperation", {
      creations: [
        dto("vocabulary.create.VocabularyCreation", {
          code,
          description: description || null,
          urlTemplate: urlTemplate || null,
        }),
      ],
    }),
    ...toTermCreations(code, terms),
  ]);
}

const changed = (value: unknown) =>
  dto("common.update.FieldUpdateValue", { value, isModified: true });

export async function sendVocabularySettings(
  session: OpenbisSession,
  { code, description, urlTemplate }: VocabularySettings,
): Promise<void> {
  await callOpenbis(session, "updateVocabularies", [
    [
      dto("vocabulary.update.VocabularyUpdate", {
        vocabularyId: toId(code),
        description: changed(description || null),
        urlTemplate: changed(urlTemplate || null),
      }),
    ],
  ]);
}

/** openBIS refuses it while a property type has the vocabulary. */
export async function sendVocabularyDeletion(
  session: OpenbisSession,
  code: string,
): Promise<void> {
  await callOpenbis(session, "deleteVocabularies", [
    [toId(code)],
    dto("vocabulary.delete.VocabularyDeletionOptions", {
      reason: DELETION_REASON,
    }),
  ]);
}

/** Counts the entities of all kinds that have a term. */
async function countUses(
  session: OpenbisSession,
  propertyCodes: readonly string[],
  term: string,
): Promise<number> {
  if (propertyCodes.length === 0) return 0;
  const counts = await Promise.all(
    TYPE_KINDS.map((kind) =>
      countMatches(
        session,
        kind,
        KIND_CRITERIA[kind].any(
          ...propertyCodes.map((code) => withPropertyText(code, "is", term)),
        ),
      ),
    ),
  );
  return counts.reduce((sum, count) => sum + count, 0);
}

/**
 * Saves the terms of a vocabulary in one transaction. openBIS refuses to
 * remove a term that an entity has, unless another one replaces it.
 */
export async function sendTerms(
  session: OpenbisSession,
  vocabularyCode: string,
  patch: TermPatch,
): Promise<TermPatchResult> {
  const found = await load(session, vocabularyCode);
  if (!found)
    return { ok: false, formError: "There is no such vocabulary any more." };
  if (!areSameTerms(found.terms, patch.base))
    return { ok: false, formError: VOCABULARY_CHANGED_ERROR };

  const toTermId = (code: string) =>
    dto("vocabulary.id.VocabularyTermPermId", { code, vocabularyCode });
  const toUpdate = (updates: unknown[]) =>
    dto("vocabulary.update.UpdateVocabularyTermsOperation", { updates });
  const stored = new Map(found.terms.map((term) => [term.code, term]));
  const added = patch.terms.filter(({ code }) => !stored.has(code));
  const removed = findRemovedTerms(patch);

  const updates = patch.terms.flatMap(
    ({ code, label, description, official }) => {
      const before = stored.get(code);
      if (!before) return [];
      const fields = {
        ...(label !== before.label && { label: changed(label || null) }),
        ...(description !== before.description && {
          description: changed(description || null),
        }),
        ...(official !== before.official && { official: changed(official) }),
      };
      return Object.keys(fields).length > 0
        ? [
            dto("vocabulary.update.VocabularyTermUpdate", {
              vocabularyTermId: toTermId(code),
              ...fields,
            }),
          ]
        : [];
    },
  );
  const order = patch.terms.map(({ code }) => code);
  // openBIS puts new terms at the end.
  const orderBefore = [...stored.keys(), ...added.map(({ code }) => code)];
  const fixed = found.terms
    .filter(({ isInternal }) => isInternal)
    .map(({ code }) => code);
  const isMoved = planTermMoves(orderBefore, order).length > 0;
  const moves =
    isMoved && !found.hasOrder && fixed.length === 0
      ? order.map((code, index) => ({ code, after: order[index - 1] ?? null }))
      : planTermMoves(orderBefore, order, fixed);

  const operations = [
    ...toTermCreations(vocabularyCode, added),
    ...(updates.length > 0 ? [toUpdate(updates)] : []),
    // One operation each: within one, openBIS mixes up the places.
    ...moves.map(({ code, after }) =>
      toUpdate([
        dto("vocabulary.update.VocabularyTermUpdate", {
          vocabularyTermId: toTermId(code),
          previousTermId: changed(after && toTermId(after)),
        }),
      ]),
    ),
    ...(removed.length > 0
      ? [
          dto("vocabulary.delete.DeleteVocabularyTermsOperation", {
            objectIds: removed.map(toTermId),
            options: dto("vocabulary.delete.VocabularyTermDeletionOptions", {
              reason: DELETION_REASON,
              replacements: removed
                .filter((code) => code in patch.replacements)
                .map((code) =>
                  dto("vocabulary.delete.VocabularyTermReplacement", {
                    replacedId: toTermId(code),
                    replacementId: toTermId(patch.replacements[code]),
                  }),
                ),
            }),
          }),
        ]
      : []),
  ];
  if (operations.length === 0) return { ok: true };
  try {
    await execute(session, operations);
    return { ok: true };
  } catch (error) {
    if (!(error instanceof OpenbisError)) throw error;
    if (!/^Vocabulary '.*'\.? is being used\./s.test(error.message)) {
      const { formError } = toSaveFailure(error, {});
      return { ok: false, formError: formError ?? error.message };
    }
  }

  // It does not say which term is used, nor how often.
  const usage = await fetchUsage(session);
  const propertyCodes = (usage.get(vocabularyCode) ?? []).map(
    ({ code }) => code,
  );
  const open = removed.filter((code) => !(code in patch.replacements));
  const counts = await Promise.all(
    open.map((code) => countUses(session, propertyCodes, code)),
  );
  const usedTerms = Object.fromEntries(
    open
      .map((code, index) => [code, counts[index]] as const)
      .filter(([, count]) => count > 0),
  );
  return Object.keys(usedTerms).length > 0
    ? { ok: false, usedTerms }
    : {
        ok: false,
        formError:
          "Entities in the trash still have a removed term. Delete them there for good, or restore them, and then try again.",
      };
}
