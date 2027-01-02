import { GROUPS_HREF, ROLES_HREF, USERS_HREF } from "@/lib/access/access";
import { INVENTORY_HREF } from "@/lib/eln/inventory";
import { EVENT_LOG_HREF } from "@/lib/events/eventLog";
import {
  PROPERTY_TYPES_HREF,
  typeListHref,
  VOCABULARIES_HREF,
} from "@/lib/masterdata/typeHref";
import { SERVER_INFO_HREF } from "./serverInfo";

export interface SettingsPageLink {
  href: string;
  label: string;
  description: string;
  /** Others do not see the page in any menu. */
  isForAdministrators?: boolean;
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
        description: "Kinds of objects, e.g. samples, and the fields they have",
      },
      {
        href: typeListHref("COLLECTION"),
        label: "Collection types",
        description: "Kinds of collections and the fields they have",
      },
      {
        href: typeListHref("DATASET"),
        label: "Dataset types",
        description: "Kinds of datasets and the fields they have",
      },
      {
        href: PROPERTY_TYPES_HREF,
        label: "Property types",
        description: "Every field of the server, and the types that use it",
      },
      {
        href: VOCABULARIES_HREF,
        label: "Vocabularies",
        description: "Lists of terms that a field lets users choose from",
      },
    ],
  },
  {
    label: "Access",
    pages: [
      {
        href: USERS_HREF,
        label: "Users",
        description: "Who can use openBIS, with their groups and roles",
      },
      {
        href: GROUPS_HREF,
        label: "User groups",
        description: "Users who get their roles together",
        // openBIS shows others nothing, or only themselves.
        isForAdministrators: true,
      },
      {
        href: ROLES_HREF,
        label: "Roles",
        description:
          "Who may do what on the server, in a space, or in a project",
        isForAdministrators: true,
      },
    ],
  },
  {
    label: "Server",
    pages: [
      {
        href: INVENTORY_HREF,
        label: "Inventory",
        description:
          "Which spaces are in the inventory, and which in the lab notebook",
        isForAdministrators: true,
      },
      {
        href: EVENT_LOG_HREF,
        label: "Log",
        description: "What was deleted for good or frozen, when, and by whom",
        isForAdministrators: true,
      },
      {
        href: SERVER_INFO_HREF,
        label: "About this server",
        description: "Versions and configuration, e.g. for the support",
      },
    ],
  },
];

/** The page with this address, or the list that leads to it. */
export const findSettingsPage = (pathname: string) =>
  SETTINGS_GROUPS.flatMap(({ pages }) => pages).find(({ href }) =>
    isSettingsPageOpen(href, pathname),
  );

/** Whether the page, or one below it, is open. */
export const isSettingsPageOpen = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`);
