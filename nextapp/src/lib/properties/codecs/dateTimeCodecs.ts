import {
  parseRawDate,
  parseRawTimestamp,
  serializeDate,
  serializeTimestamp,
} from "../format/dateTime";
import type { PropertyCodec } from "../model";

/** DATE: raw string or epoch ms ⇄ `"YYYY-MM-DD"`. */
export const dateCodec: PropertyCodec<string> = {
  parse: parseRawDate,
  serialize: serializeDate,
};

/**
 * TIMESTAMP: raw string or epoch ms ⇄ `"YYYY-MM-DDTHH:mm:ss+00:00"` (UTC). Also the
 * item codec of `ARRAY_TIMESTAMP` (#607).
 */
export const timestampCodec: PropertyCodec<string> = {
  parse: parseRawTimestamp,
  serialize: serializeTimestamp,
};
