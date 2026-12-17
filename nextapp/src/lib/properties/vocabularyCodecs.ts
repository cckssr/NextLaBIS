import type {
  PropertyCodec,
  PropertyValidator,
  RawPropertyValue,
  VocabularyTerm,
} from "./model";
import type { PropertyFieldState } from "./fieldState";
import { normalizeRawValue } from "./rawPropertyValue";

/** Error texts of CONTROLLEDVOCABULARY, shared by codec, validator and tests. */
export const VOCABULARY_ERRORS = {
  notText: (stored: string) =>
    `Stored value "${stored}" is not a vocabulary term code`,
  unknownTerm: (code: string) =>
    `"${code}" is not a term of this vocabulary any more`,
} as const;

/**
 * CONTROLLEDVOCABULARY: raw term code (string) ⇄ `string`.
 *
 * openBIS stores the term *code* as the property value. The codec does not
 * know the vocabulary (a property type's terms are separate data), so it only
 * checks the shape; whether the code is a term is `validateVocabularyTerm`.
 * Surrounding whitespace is ignored.
 */
export const vocabularyCodec: PropertyCodec<string> = {
  parse(raw: RawPropertyValue) {
    const value = normalizeRawValue(raw);
    if (value === null) return { ok: true, value: null };
    if (typeof value === "string") {
      const code = value.trim();
      return { ok: true, value: code === "" ? null : code };
    }
    return { ok: false, error: VOCABULARY_ERRORS.notText(String(value)) };
  },
  serialize: (value) => (value === null ? null : value),
};

/**
 * Finds a term by code. openBIS upper-cases term codes, so a stored "cdse"
 * means CDSE: the match ignores case and returns the term's own spelling.
 */
export function findVocabularyTerm(
  terms: readonly VocabularyTerm[],
  code: string,
): VocabularyTerm | undefined {
  const wanted = code.toUpperCase();
  return terms.find((term) => term.code.toUpperCase() === wanted);
}

/**
 * Field-level validation of a typed value against the vocabulary: the code
 * must be a term. Mandatory is form-level. A term that is not official yet is
 * valid; the field only marks it.
 */
export function validateVocabularyTerm(
  terms: readonly VocabularyTerm[],
): PropertyValidator<string> {
  return (value) => {
    if (value === null) return null;
    return findVocabularyTerm(terms, value)
      ? null
      : VOCABULARY_ERRORS.unknownTerm(value);
  };
}

/**
 * Like `rawToFieldState`, but also checks the code against the vocabulary.
 * A code that is no term (any more) is kept as `invalidValue` with an error,
 * never dropped. A known code is returned in the term's own spelling.
 */
export function rawToVocabularyFieldState(
  terms: readonly VocabularyTerm[],
  raw: RawPropertyValue | undefined,
): PropertyFieldState<string> {
  const parsed = vocabularyCodec.parse(raw ?? null);
  if (!parsed.ok) {
    return { value: null, invalidValue: String(raw), error: parsed.error };
  }
  if (parsed.value === null) return { value: null };
  const term = findVocabularyTerm(terms, parsed.value);
  if (term) return { value: term.code };
  return {
    value: null,
    invalidValue: parsed.value,
    error: VOCABULARY_ERRORS.unknownTerm(parsed.value),
  };
}
