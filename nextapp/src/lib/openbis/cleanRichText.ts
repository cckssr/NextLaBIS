import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { isRichTextProperty } from "@/lib/richText/richTextValue";
import { hasEmbeddedImage, toCleanHtml } from "@/lib/richText/safeHtml";

const IMAGE_ERROR =
  "openBIS does not accept images inside the text. Remove them, then try again.";

/**
 * Cleans the rich text among the values as the ELN does before it writes,
 * because the API stores everything as it comes (decision 16).
 *
 * @returns All values, or errors at the texts that cannot be written
 */
export function cleanRichText(
  assignments: readonly PropertyAssignment[],
  values: RawPropertyValues,
):
  | { values: RawPropertyValues; propertyErrors?: undefined }
  | { propertyErrors: Record<string, string> } {
  const cleaned = { ...values };
  const propertyErrors: Record<string, string> = {};
  for (const { propertyType } of assignments) {
    const { code } = propertyType;
    const value = values[code];
    if (!isRichTextProperty(propertyType) || typeof value !== "string")
      continue;
    const html = toCleanHtml(value);
    if (hasEmbeddedImage(html)) propertyErrors[code] = IMAGE_ERROR;
    cleaned[code] = html;
  }
  return Object.keys(propertyErrors).length > 0
    ? { propertyErrors }
    : { values: cleaned };
}
