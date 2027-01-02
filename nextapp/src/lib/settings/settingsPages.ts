import {
  PROPERTY_TYPES_HREF,
  typeListHref,
  VOCABULARIES_HREF,
} from "@/lib/masterdata/typeHref";

export interface SettingsPageLink {
  href: string;
  label: string;
  description: string;
}

export interface SettingsGroup {
  label: string;
  pages: readonly SettingsPageLink[];
}

/** Overview of all settings. */
export const SETTINGS_HREF = "/settings";

/** Every page of the settings, as the header, the navigation, and the overview list them. */
export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  {
    label: "Data model",
    pages: [
      {
        href: typeListHref("OBJECT"),
        label: "Object types",
        description:
          "Kinds of objects, e.g. samples, and the properties they have",
      },
      {
        href: typeListHref("COLLECTION"),
        label: "Collection types",
        description: "Kinds of collections and the properties they have",
      },
      {
        href: typeListHref("DATASET"),
        label: "Dataset types",
        description: "Kinds of datasets and the properties they have",
      },
      {
        href: PROPERTY_TYPES_HREF,
        label: "Property types",
        description: "Every property of the server, and the types that use it",
      },
      {
        href: VOCABULARIES_HREF,
        label: "Vocabularies",
        description: "Lists of terms that a field lets users choose from",
      },
    ],
  },
];

/** Whether the page, or one below it, is open. */
export const isSettingsPageOpen = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`);
