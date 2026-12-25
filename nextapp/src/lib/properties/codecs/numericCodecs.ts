import type { PropertyCodec, PropertyValidator } from "../model";
import {
  NUMBER_ERRORS,
  isInIntegerRange,
  parseRawInteger,
  parseRawNumber,
} from "../format/numberFormat";

/**
 * Writes a number in machine format ("." decimal, `e` exponent). Strings are
 * what older servers expect, and the only form that carries a large INTEGER
 * exactly.
 */
function serializeNumber(value: number | bigint | null) {
  return value === null ? null : String(value);
}

/**
 * INTEGER: raw string or number ⇄ `bigint`. openBIS stores a Java long, which
 * a `number` cannot hold exactly beyond 2^53.
 */
export const integerCodec: PropertyCodec<bigint> = {
  parse: parseRawInteger,
  serialize: serializeNumber,
};

/** REAL: raw string or number ⇄ `number`. */
export const realCodec: PropertyCodec<number> = {
  parse: parseRawNumber,
  serialize: serializeNumber,
};

/** Field-level validation of a typed INTEGER value. */
export const validateInteger: PropertyValidator<bigint> = (value) =>
  value === null || isInIntegerRange(value) ? null : NUMBER_ERRORS.integerRange;

/** Field-level validation of a typed REAL value. */
export const validateReal: PropertyValidator<number> = (value) => {
  if (value === null) return null;
  return Number.isFinite(value) ? null : NUMBER_ERRORS.tooLarge;
};
