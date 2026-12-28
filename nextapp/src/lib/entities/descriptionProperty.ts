import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import type { EntityPatch } from "./entityPatch";

const DESCRIPTION = "DESCRIPTION";

/**
 * The description of a space or project in the shape of a property. openBIS
 * keeps it as a field of its own, but it behaves like a rich text property,
 * so the state of the property form can hold it, with its local draft.
 */
export const DESCRIPTION_PROPERTY = {
  code: DESCRIPTION,
  assignments: [
    {
      propertyType: {
        code: DESCRIPTION,
        label: "Description",
        dataType: "MULTILINE_VARCHAR",
        metaData: { custom_widget: "Word Processor" },
      },
      mandatory: false,
      ordinal: 1,
      showInEditView: true,
    },
  ] satisfies PropertyAssignment[],
};

/** The description as the value of `DESCRIPTION_PROPERTY`. */
export const toDescriptionValues = (
  description: string | null,
): RawPropertyValues => ({ [DESCRIPTION]: description });

/** The change of the description in the field of the patch that is its own. */
export function toDescriptionPatch({
  properties,
  before,
}: EntityPatch): EntityPatch {
  const value = properties?.[DESCRIPTION];
  if (value === undefined) return {};
  return { description: typeof value === "string" ? value : null, before };
}
