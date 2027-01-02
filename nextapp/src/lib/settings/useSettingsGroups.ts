"use client";

import { createContext, useContext } from "react";

import { SETTINGS_GROUPS, type SettingsGroup } from "./settingsPages";

/** Whether the user is an administrator of the server. */
export const IsAdministratorContext = createContext(false);

/** The pages of the settings, without those that are of no use to this user. */
export function useSettingsGroups(): readonly SettingsGroup[] {
  const isAdministrator = useContext(IsAdministratorContext);
  if (isAdministrator) return SETTINGS_GROUPS;
  return SETTINGS_GROUPS.map(({ label, pages }) => ({
    label,
    pages: pages.filter(({ isForAdministrators }) => !isForAdministrators),
  })).filter(({ pages }) => pages.length > 0);
}
