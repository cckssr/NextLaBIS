import type { RawPropertyValues } from "../properties/model";

/**
 * Raw DATE and TIMESTAMP values beyond the happy path of `quantumDotValues`
 * (`SYNTHESIS_DATE`, `EXPIRATION_DATE`). Types come from `mockPropertyTypes`.
 */

/** Valid values in other legal spellings the codecs must read. */
export const dateTimeEdgeCaseValues: RawPropertyValues = {
  // negative offset, seconds, and a time just before midnight
  "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": "2026-12-31 23:59:59 -0500",
  // first day the calendar can show for a leap year
  "QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE": "2024-02-29",
};

/** Stored values that do not parse. Fields keep and show them. */
export const dateTimeInvalidValues: RawPropertyValues = {
  // not a calendar day
  "QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE": "2026-02-30",
  // free text
  "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": "next Friday",
};

/** The same kinds of values in native form: epoch ms (carries no zone). */
export const dateTimeNativeValues: RawPropertyValues = {
  // 2026-02-12T00:00:00Z
  "QUANTUM_DOT_SAMPLE.SYNTHESIS_DATE": 1770854400000,
  // 2026-09-29T22:00:00Z
  "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": 1790719200000,
};
