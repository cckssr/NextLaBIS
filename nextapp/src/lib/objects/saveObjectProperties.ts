import type { RawPropertyValues } from "@/lib/properties/model";
import type { PropertySaveResult } from "@/lib/properties/propertySave";

/**
 * Save the changed properties (raw values by code, `null` to unset one) of
 * an object.
 * Phase 1: Accepts every change and stores nothing; a reload shows the mock
 * values again.
 * Phase 2: Will update the object through the openBIS API. The API does not
 * detect concurrent changes, so load the object again first and compare with
 * `isSamePropertyValue`.
 */
export const saveObjectProperties: (
  permId: string,
  patch: RawPropertyValues,
) => Promise<PropertySaveResult> = async () => ({ ok: true });
