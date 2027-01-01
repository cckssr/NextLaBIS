/**
 * Raw JSON values for `MEASUREMENT_SETTINGS` (see `mockPropertyTypes`)
 * beyond the regular, minified value in `quantumDotValues`.
 */
import type { RawPropertyValue } from "@/lib/properties/model";

/** Already formatted with two spaces: "Format JSON" has nothing to do. */
export const jsonFormattedValue: string = `{
  "integrationTimeMs": 200,
  "excitationNm": 405,
  "filters": [
    "LP450"
  ]
}`;

/**
 * Numbers `JSON.parse` would change: `1.0` and `5e2` keep their notation,
 * the counter is beyond 2^53. Formatting must keep them exactly.
 */
export const jsonPrecisionValue: string =
  '{"gain":1.0,"exposureUs":5e2,"frameCounter":9007199254740993,"label":"a, b: {c}"}';

/** A full instrument export, long enough to collapse in view mode. */
export const jsonLongValue: string = JSON.stringify({
  instrument: { vendor: "Horiba", model: "FluoroMax-4", serial: "FM4-1187" },
  excitation: { wavelengthNm: 405, slitNm: 2.5, lamp: "Xe 150 W" },
  emission: { startNm: 450, endNm: 750, stepNm: 0.5, slitNm: 1.0 },
  detector: { type: "PMT", voltageV: 950, integrationTimeMs: 200 },
  filters: ["LP450", "ND1"],
  corrections: { dark: true, excitation: true, emission: true },
  scans: [
    { index: 1, startedAt: "2026-02-13T09:15:00+01:00", averages: 3 },
    { index: 2, startedAt: "2026-02-13T09:21:00+01:00", averages: 3 },
    { index: 3, startedAt: "2026-02-13T09:27:00+01:00", averages: 3 },
  ],
  operator: "jdoe",
  notes:
    "Sample diluted 1:10 in toluene before the measurement; cuvette rinsed twice.",
});

/** `jsonLongValue` indented, for the growing input. */
export const jsonLongFormattedValue: string = JSON.stringify(
  JSON.parse(jsonLongValue),
  null,
  2,
);

/** Not JSON: single quotes and a trailing comma, as hand-written configs often have. */
export const jsonInvalidValue: string =
  "{'integrationTimeMs': 200, 'filters': ['LP450'],}";

/** A JSON array sent as a native list instead of a string. */
export const jsonNativeListValue: RawPropertyValue = [405, 532, 633];
