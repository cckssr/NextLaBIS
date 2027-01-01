import { describe, expect, it } from "vitest";

import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import { coreMaterialTerms } from "@/lib/mocks/mockPropertyTypes";
import { propertyValueCases } from "@/lib/mocks/propertyValueCases";

import { getPropertyCodec } from "./codecRegistry";
import type { PropertyDataType, PropertyValidator } from "../model";
import { objectReferenceValidator } from "./objectCodecs";
import { vocabularyTermValidator } from "./vocabularyCodecs";

const lookups: Partial<Record<PropertyDataType, PropertyValidator<string>>> = {
  CONTROLLEDVOCABULARY: vocabularyTermValidator(coreMaterialTerms),
  OBJECT: objectReferenceValidator(mockReferenceObjects),
};

describe("propertyValueCases", () => {
  for (const [dataType, cases] of Object.entries(propertyValueCases)) {
    const type = dataType as PropertyDataType;
    describe(type, () => {
      const codec = getPropertyCodec({ code: "X", label: "X", dataType: type });
      it.each(cases)("$note → $expected", ({ raw, expected, text }) => {
        expect(codec).not.toBeNull();
        const result = codec!.parse(raw ?? null);
        if (expected === "invalid") {
          expect(result.ok).toBe(false);
          return;
        }
        expect(result).toMatchObject({ ok: true });
        const value = result.ok ? result.value : null;
        if (expected === "unset") expect(value).toBeNull();
        else expect(value).not.toBeNull();
        if (text !== undefined) expect(codec!.serialize(value)).toBe(text);
        const lookup = lookups[type];
        if (expected === "unknown")
          expect(lookup?.(value as string)).toBeTruthy();
        if (expected === "valid" && lookup)
          expect(lookup(value as string)).toBeNull();
      });
    });
  }
});
