import type { PropertyCodec, RawPropertyValue } from "../model";

/**
 * A legacy openBIS material, identified by code and material type code
 * (`MaterialPermId` in the API).
 */
export interface MaterialReference {
  code: string;
  typeCode: string;
}

/**
 * openBIS writes a material reference as `CODE (TYPE)`, e.g.
 * `CDSE (CHEMICAL)` (dynamic property scripts build it with
 * `material(code, typeCode)`). Whether the V3 JSON-RPC API sends exactly
 * this text is confirmed in Phase 2.
 */
const MATERIAL_REFERENCE_REGEX = /^([^\s()]+)\s*\(([^\s()]+)\)$/;

export const MATERIAL_ERRORS = {
  format: (raw: string) =>
    `"${raw}" is not a material reference, expected CODE (TYPE)`,
};

/** Formats a material reference as openBIS writes it. */
export function formatMaterialReference(material: MaterialReference): string {
  return `${material.code} (${material.typeCode})`;
}

/**
 * Codec for legacy `MATERIAL` properties. Accepts only the `CODE (TYPE)`
 * string: the API sends no other form. Kept for reading old data; NextLaBIS
 * never writes material references (see "Properties/Introduction", section MATERIAL).
 */
export const materialCodec: PropertyCodec<MaterialReference> = {
  parse(raw: RawPropertyValue) {
    if (raw === null || raw === "") return { ok: true, value: null };
    if (typeof raw !== "string")
      return { ok: false, error: MATERIAL_ERRORS.format(String(raw)) };
    const text = raw.trim();
    if (text === "") return { ok: true, value: null };
    const match = MATERIAL_REFERENCE_REGEX.exec(text);
    if (!match) return { ok: false, error: MATERIAL_ERRORS.format(text) };
    return { ok: true, value: { code: match[1], typeCode: match[2] } };
  },
  serialize(value) {
    return value === null ? null : formatMaterialReference(value);
  },
};
