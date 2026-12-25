import type { PropertyCodec } from "../model";
import { parseRawInteger, parseRawNumber } from "../format/numberFormat";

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
