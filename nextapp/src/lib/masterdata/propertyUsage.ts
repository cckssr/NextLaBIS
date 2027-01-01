import type { PropertyTypeDefinition } from "@/lib/properties/model";
import type { PropertyTypeSummary } from "./model";

/** What the list of property types shows of one; its terms stay on the server. */
export const toPropertyTypeSummary = (
  {
    code,
    label,
    description,
    dataType,
    multiValue = false,
    managedInternally = false,
  }: PropertyTypeDefinition,
  usageCount: number,
): PropertyTypeSummary => ({
  code,
  label,
  description,
  dataType,
  multiValue,
  isInternal: managedInternally,
  usageCount,
});
