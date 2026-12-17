import type { PropertyCodec, PropertyValidator } from "./model";
import { NUMBER_ERRORS, parseRawNumber } from "./numberFormat";

/**
 * Writes a number in machine format ("." decimal, `e` exponent). Strings are
 * what older servers expect; whether a server takes native numbers as well
 * is confirmed in Phase 2.
 */
function serializeNumber(value: number | null) {
  return value === null ? null : String(value);
}

/** INTEGER: raw string or number ⇄ `number`. */
export const integerCodec: PropertyCodec<number> = {
  parse: (raw) => parseRawNumber(raw, { integer: true }),
  serialize: serializeNumber,
};

/** REAL: raw string or number ⇄ `number`. */
export const realCodec: PropertyCodec<number> = {
  parse: (raw) => parseRawNumber(raw),
  serialize: serializeNumber,
};

/**
 * Field-level validation of a typed INTEGER value. Values beyond 2^53 lose
 * precision in JavaScript (openBIS stores a Java long); documented, not
 * checked.
 */
export const validateInteger: PropertyValidator<number> = (value) => {
  if (value === null) return null;
  if (!Number.isFinite(value)) return NUMBER_ERRORS.tooLarge;
  return Number.isInteger(value) ? null : NUMBER_ERRORS.integer;
};

/** Field-level validation of a typed REAL value. */
export const validateReal: PropertyValidator<number> = (value) => {
  if (value === null) return null;
  return Number.isFinite(value) ? null : NUMBER_ERRORS.tooLarge;
};
