import type {
  PropertyAssignment,
  PropertyTypeDefinition,
} from "@/lib/properties/model";

/** Data type as openBIS names it, with what limits its values. */
export function describeDataType({
  dataType,
  multiValue,
  vocabularyCode,
  objectTypeCode,
}: Pick<
  PropertyTypeDefinition,
  "dataType" | "multiValue" | "vocabularyCode" | "objectTypeCode"
>): string {
  const limit = vocabularyCode ?? objectTypeCode;
  return [
    limit ? `${dataType} (${limit})` : dataType,
    multiValue && "several values",
  ]
    .filter(Boolean)
    .join(", ");
}

/** What a type demands of a property, one entry for each rule. */
export function describeRules({
  mandatory,
  unique,
  pattern,
  patternType,
  showInEditView,
  plugin,
}: PropertyAssignment): string[] {
  return [
    mandatory && "Mandatory",
    unique && "Unique",
    pattern &&
      patternType !== "NONE" &&
      `${patternType === "RANGES" ? "Ranges" : patternType === "VALUES" ? "Values" : "Pattern"}: ${pattern}`,
    !showInEditView && "Not in the edit form",
    plugin && `Set by the script ${plugin.name}`,
  ].filter((rule) => typeof rule === "string" && rule !== "") as string[];
}
