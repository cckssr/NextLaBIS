import type { PropertyCodec, RawPropertyValue } from "../model";

/** What a field needs from a raw value: see `PropertyFieldProps`. */
export interface PropertyFieldState<TValue> {
  value: TValue | null;
  /** The raw value as text when it does not parse. */
  invalidValue?: string;
  /** Why it does not parse. */
  error?: string;
}

/**
 * Parses a raw openBIS value with the data type's codec. A value that does
 * not parse is kept as `invalidValue`, so the field can show it and the user
 * can correct it instead of losing it.
 */
export function rawToFieldState<TValue>(
  codec: PropertyCodec<TValue>,
  raw: RawPropertyValue | undefined,
): PropertyFieldState<TValue> {
  const result = codec.parse(raw ?? null);
  if (result.ok) return { value: result.value };
  return { value: null, invalidValue: String(raw), error: result.error };
}
