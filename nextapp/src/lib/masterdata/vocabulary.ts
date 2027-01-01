/** Vocabularies and how their terms change; see docs/modules/settings.md. */
import { isRecord } from "@/lib/entities/requestBody";
import {
  normalizeEntityCode,
  validateEntityCode,
} from "@/lib/entities/entityCode";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import type { PropertyDataType } from "@/lib/properties/model";
import {
  checkLength,
  MAX_CODE,
  MAX_LABEL,
  suggestCode,
  type SettingErrors,
} from "./typeSettings";

/** A vocabulary in the list of all. */
export interface VocabularySummary {
  code: string;
  description?: string;
  termCount: number;
  /** Belongs to openBIS or its ELN. */
  isInternal: boolean;
  /** Number of property types that have it. */
  usageCount: number;
}

/** What an administrator can change about a term. Empty texts are not set. */
export interface TermSettings {
  code: string;
  label: string;
  description: string;
  /** Added or approved by an administrator. openBIS cannot take it back. */
  official: boolean;
}

export interface VocabularyTermDetails extends TermSettings {
  /** openBIS itself added it, and nobody else can change it. */
  isInternal: boolean;
  /** Who added it and when, if known. */
  added?: { by?: PersonRef; at: Date };
}

/** What an administrator can set for a vocabulary, besides its terms. */
export interface VocabularySettings {
  code: string;
  description: string;
  /** Address of a term, with `${term}` in the place of its code. */
  urlTemplate: string;
}

export interface VocabularyDetails extends VocabularySettings {
  isInternal: boolean;
  /** In display order. */
  terms: VocabularyTermDetails[];
  /** The property types that have it. */
  usedIn: { code: string; label: string; dataType: PropertyDataType }[];
}

/** All terms of a vocabulary as the user wants them, in this order. */
export interface TermPatch {
  /** The terms as they were when the user started. */
  base: TermSettings[];
  terms: TermSettings[];
  /** What entities get instead of a removed term, by its code. */
  replacements: Record<string, string>;
}

export type TermPatchResult =
  | { ok: true }
  | {
      ok: false;
      formError?: string;
      /** By the code of the term. */
      fieldErrors?: Record<string, string>;
      /** Entities with a removed term, which needs a replacement. */
      usedTerms?: Record<string, number>;
      errorCode?: string;
    };

export type SaveTerms = (
  vocabularyCode: string,
  patch: TermPatch,
) => Promise<TermPatchResult>;

export const EMPTY_VOCABULARY: VocabularySettings = {
  code: "",
  description: "",
  urlTemplate: "",
};

export const VOCABULARY_CHANGED_ERROR =
  "Someone else has changed this vocabulary in the meantime. Load the page again to start from the current terms.";

/** More does not fit into the database of openBIS. */
const MAX_TERM_CODE = 50;
const MAX_URL = 250;

/** Where a term stands in the address template. */
const PLACEHOLDER = "${term}";

export const toTermSettings = ({
  code,
  label,
  description,
  official,
}: TermSettings): TermSettings => ({ code, label, description, official });

/** Whether two lists have the same terms, in the same order. */
export const areSameTerms = (a: TermSettings[], b: TermSettings[]) =>
  JSON.stringify(a.map(toTermSettings)) ===
  JSON.stringify(b.map(toTermSettings));

export const findRemovedTerms = ({ base, terms }: TermPatch): string[] =>
  base
    .map(({ code }) => code)
    .filter((code) => !terms.some((term) => term.code === code));

/** Unlike other codes, that of a term may have a colon. */
const checkTermCode = (code: string): string | null =>
  validateEntityCode(code.replaceAll(":", "")) &&
  "Use only letters without accents, digits, “_”, “-”, “:”, and “.”";

/** What openBIS would refuse about each term, in the order of the list. */
export function findTermErrors(
  terms: readonly TermSettings[],
): SettingErrors<TermSettings>[] {
  const taken = new Set<string>();
  return terms.map(({ code, label }) => {
    const codeError = !code
      ? "Required"
      : taken.has(code)
        ? "This code is taken already"
        : (checkTermCode(code) ?? checkLength(code, MAX_TERM_CODE));
    taken.add(code);
    const labelError = checkLength(label, MAX_LABEL);
    return {
      ...(codeError && { code: codeError }),
      ...(labelError && { label: labelError }),
    };
  });
}

/** What openBIS would refuse about a vocabulary, or what would not work. */
export function checkVocabulary({
  code,
  urlTemplate,
}: VocabularySettings): SettingErrors<VocabularySettings> {
  const normalized = normalizeEntityCode(code);
  const codeError = normalized
    ? (validateEntityCode(normalized) ?? checkLength(normalized, MAX_CODE))
    : "Required";
  const template = urlTemplate.trim();
  const urlError =
    template && !toTermUrl(template, "X")
      ? `Start with https:// and put ${PLACEHOLDER} where the code belongs`
      : checkLength(template, MAX_URL);
  return {
    ...(codeError && { code: codeError }),
    ...(urlError && { urlTemplate: urlError }),
  };
}

export const cleanVocabulary = (
  settings: VocabularySettings,
): VocabularySettings => ({
  code: normalizeEntityCode(settings.code),
  description: settings.description.trim(),
  urlTemplate: settings.urlTemplate.trim(),
});

/** Address of a term, or `null` if the template does not lead to a website. */
export const toTermUrl = (template: string, code: string): string | null =>
  /^https?:\/\//i.test(template) && template.includes(PLACEHOLDER)
    ? template.replaceAll(PLACEHOLDER, encodeURIComponent(code))
    : null;

/** A row of a spreadsheet. Empty cells stay empty. */
export interface TermRowInput {
  code: string;
  label: string;
  description: string;
  /** What stood in the place of the code, if it is none. */
  name: string;
}

/** Reads the columns code, label, and description, or only names. */
export function parseTermRows(text: string): TermRowInput[] {
  const rows = text
    .split(/\r?\n/)
    .map((row) => row.split("\t").map((cell) => cell.trim()))
    .filter(([first]) => first);
  const hasHeader =
    rows.length > 1 &&
    /^code$/i.test(rows[0][0]) &&
    /^(label)?$/i.test(rows[0][1] ?? "");
  return rows
    .slice(hasHeader ? 1 : 0)
    .map(([first, label = "", description = ""]) => {
      const code = first.toUpperCase();
      return {
        code: checkTermCode(code)
          ? suggestCode(first).slice(0, MAX_TERM_CODE)
          : code,
        label,
        description,
        name: first === code ? "" : first,
      };
    });
}

/** A new term of a row; a name is its label if there is no other. */
export const toTerm = ({
  code,
  label,
  description,
  name,
}: TermRowInput): TermSettings => ({
  code,
  label: label || name,
  description,
  official: true,
});

/**
 * Changes the terms that have rows already; empty cells change nothing, and a
 * removed term comes back. Terms of openBIS stay as they are.
 *
 * @returns The terms in their old order, and the rows for new ones
 */
export function applyTermRows<
  T extends TermSettings & { isInternal: boolean; isRemoved: boolean },
>(terms: readonly T[], rows: readonly TermRowInput[]) {
  const known = new Set(terms.map(({ code }) => code));
  const byCode = new Map(rows.map((row) => [row.code, row]));
  return {
    terms: terms.map((term): T => {
      const row = byCode.get(term.code);
      if (!row || term.isInternal) return term;
      return {
        ...term,
        label: row.label || term.label,
        description: row.description || term.description,
        isRemoved: false,
      };
    }),
    added: rows.filter(({ code }) => !known.has(code)),
  };
}

/** Positions of a longest part of the list that is in order already. */
function findSorted(ranks: readonly number[]): Set<number> {
  const length: number[] = [];
  const previous: number[] = [];
  let last = -1;
  ranks.forEach((rank, index) => {
    length[index] = 1;
    previous[index] = -1;
    for (let i = 0; i < index; i++)
      if (ranks[i] < rank && length[i] >= length[index]) {
        length[index] = length[i] + 1;
        previous[index] = i;
      }
    if (last === -1 || length[index] > length[last]) last = index;
  });
  const sorted = new Set<number>();
  for (let i = last; i !== -1; i = previous[i]) sorted.add(i);
  return sorted;
}

export interface TermMove {
  code: string;
  /** The term before it; `null` at the start. */
  after: string | null;
}

/**
 * As few moves as possible that lead from one order to another, one after the
 * other.
 *
 * @param fixed Terms that must not move. Then all others do.
 */
export function planTermMoves(
  from: readonly string[],
  to: readonly string[],
  fixed: readonly string[] = [],
): TermMove[] {
  const before = new Set(from);
  const kept = to.filter((code) => before.has(code));
  const places = new Map(to.map((code, index) => [code, index]));
  const ranks = from.flatMap((code) => places.get(code) ?? []);
  const isSorted =
    kept.length === to.length &&
    ranks.every((rank, index) => index === 0 || ranks[index - 1] < rank);
  if (isSorted) return [];
  const staying =
    fixed.length > 0
      ? new Set(fixed)
      : new Set([...findSorted(ranks)].map((index) => to[ranks[index]]));
  return to.flatMap((code, index) =>
    staying.has(code) ? [] : [{ code, after: to[index - 1] ?? null }],
  );
}

const isTerm = (value: unknown): value is TermSettings =>
  isRecord(value) &&
  typeof value.code === "string" &&
  typeof value.label === "string" &&
  typeof value.description === "string" &&
  typeof value.official === "boolean";

/** The body of a request; `null` if the browser sent something else. */
export function parseTermPatch(body: unknown): TermPatch | null {
  if (!isRecord(body)) return null;
  const { base, terms, replacements } = body;
  return Array.isArray(base) &&
    base.every(isTerm) &&
    Array.isArray(terms) &&
    terms.every(isTerm) &&
    isRecord(replacements) &&
    Object.values(replacements).every((code) => typeof code === "string")
    ? { base, terms, replacements: replacements as Record<string, string> }
    : null;
}

/** A new vocabulary and its terms; `null` if the browser sent something else. */
export function parseNewVocabulary(
  body: unknown,
): { settings: VocabularySettings; terms: TermSettings[] } | null {
  if (!isRecord(body) || !Array.isArray(body.terms)) return null;
  const settings = parseVocabulary(body.settings);
  return settings && body.terms.every(isTerm)
    ? { settings, terms: body.terms }
    : null;
}

/** All settings of a vocabulary; `null` if the browser sent something else. */
export function parseVocabulary(body: unknown): VocabularySettings | null {
  if (!isRecord(body)) return null;
  const { code, description, urlTemplate } = body;
  return typeof code === "string" &&
    typeof description === "string" &&
    typeof urlTemplate === "string"
    ? { code, description, urlTemplate }
    : null;
}
