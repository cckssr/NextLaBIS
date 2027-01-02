/**
 * Which spaces belong to the inventory, as the settings of the openBIS ELN
 * say. They are lists of codes in the JSON of the settings.
 */

export const INVENTORY_HREF = "/settings/inventory";

/** Where the navigation shows a space, and who gets a role in new ones. */
export type SpaceUse = "NOTEBOOK" | "INVENTORY" | "INVENTORY_READ_ONLY";

export type InventoryUse = Exclude<SpaceUse, "NOTEBOOK">;

/** Settings of the whole server, or of a group of the ELN. */
export interface ElnSettings {
  /** permId of the object they are in. */
  id: string;
  /** Start of the codes of its spaces, e.g. `LAB` of `LAB_METHODS`; empty for the whole server. */
  group: string;
  /** `null` if it is not the JSON of an object. */
  values: Record<string, unknown> | null;
}

const LIST_KEYS: Record<InventoryUse, string> = {
  INVENTORY: "inventorySpaces",
  INVENTORY_READ_ONLY: "inventorySpacesReadOnly",
};

/** Ends of the space codes that the ELN counts as inventory without a setting. */
const DEFAULT_ENDS: Record<InventoryUse, readonly string[]> = {
  INVENTORY: ["MATERIALS", "METHODS", "STORAGE", "STOCK_CATALOG"],
  INVENTORY_READ_ONLY: ["ELN_SETTINGS", "STOCK_ORDERS", "PUBLICATIONS"],
};

const USES = Object.keys(LIST_KEYS) as InventoryUse[];

const readList = ({ values }: ElnSettings, use: InventoryUse) => {
  const list = values?.[LIST_KEYS[use]];
  return Array.isArray(list) ? (list as unknown[]) : undefined;
};

const hasDefaultUse = (code: string, use: InventoryUse) =>
  DEFAULT_ENDS[use].some((end) => code.endsWith(end));

/**
 * The use of the space with a code. The lists of all groups count together.
 * The defaults of the ELN apply to a list nobody saved.
 */
export function getSpaceUse(
  settings: readonly ElnSettings[],
): (code: string) => SpaceUse {
  const rules = USES.map((use) => {
    const saved = settings.flatMap((entry) => readList(entry, use) ?? []);
    const isSaved = settings.some((entry) => readList(entry, use));
    const codes = new Set(saved);
    return {
      use,
      matches: (code: string) =>
        isSaved ? codes.has(code) : hasDefaultUse(code, use),
    };
  });
  return (code) =>
    rules.findLast(({ matches }) => matches(code))?.use ?? "NOTEBOOK";
}

/** Spaces that the ELN itself needs in the inventory. It does not let go of them either. */
export const isFixedSpace = (
  settings: readonly ElnSettings[],
  code: string,
): boolean =>
  ["", ...settings.map(({ group }) => group && `${group}_`)].some((start) =>
    Object.values(DEFAULT_ENDS)
      .flat()
      .some((end) => code === start + end),
  );

/**
 * The settings that a space belongs to: those of its group if they have lists
 * of their own, otherwise those of the whole server.
 */
export const findSettingsOf = (
  settings: readonly ElnSettings[],
  code: string,
): ElnSettings | undefined =>
  settings.find(
    (entry) =>
      entry.group &&
      code.startsWith(`${entry.group}_`) &&
      USES.some((use) => readList(entry, use)),
  ) ?? settings.find(({ group }) => !group);

/** The settings without the code in any list; only those that change. */
export const withoutSpace = (
  settings: readonly ElnSettings[],
  code: string,
): ElnSettings[] =>
  settings.flatMap((entry) => {
    const uses = USES.filter((use) => readList(entry, use)?.includes(code));
    if (uses.length === 0) return [];
    const lists = uses.map((use) => [
      LIST_KEYS[use],
      readList(entry, use)?.filter((other) => other !== code),
    ]);
    return [
      { ...entry, values: { ...entry.values, ...Object.fromEntries(lists) } },
    ];
  });

/**
 * Plans what to save so that a space gets a use. All other settings stay as
 * they are. A list that was never saved starts with the defaults, because they
 * no longer apply as soon as it exists.
 *
 * @param spaceCodes All spaces of the server
 * @returns The settings that change; `null` if there are none to save it in
 */
export function planSpaceUse(
  settings: readonly ElnSettings[],
  spaceCodes: readonly string[],
  code: string,
  use: SpaceUse,
): ElnSettings[] | null {
  const target = findSettingsOf(settings, code);
  // Saving would replace whatever an administrator has written into it.
  if (!target || settings.some(({ values }) => values === null)) return null;
  if (getSpaceUse(settings)(code) === use) return [];

  const lists = USES.map((listUse) => {
    const list = readList(target, listUse) ?? [
      ...new Set([
        ...DEFAULT_ENDS[listUse],
        ...spaceCodes.filter((space) => hasDefaultUse(space, listUse)),
      ]),
    ];
    const others = list.filter((other) => other !== code);
    return [LIST_KEYS[listUse], use === listUse ? [...others, code] : others];
  });
  return [
    ...withoutSpace(settings, code).filter(({ id }) => id !== target.id),
    { ...target, values: { ...target.values, ...Object.fromEntries(lists) } },
  ];
}

/** The uses, in the order of the forms. */
export const SPACE_USES: readonly SpaceUse[] = ["NOTEBOOK", ...USES];

export const SPACE_USE_LABELS: Record<SpaceUse, string> = {
  NOTEBOOK: "Lab notebook",
  INVENTORY: "Inventory",
  INVENTORY_READ_ONLY: "Inventory, read-only",
};

export const isSpaceUse = (value: unknown): value is SpaceUse =>
  SPACE_USES.some((use) => use === value);
export const isInventoryUse = (value: unknown): value is InventoryUse =>
  USES.some((use) => use === value);
