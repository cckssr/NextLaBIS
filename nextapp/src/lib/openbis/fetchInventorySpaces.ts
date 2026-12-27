import type { SampleDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PROPERTIES } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { objects, withObjectType } from "./searchCriteria";

/** Ends of the space codes that the ELN counts as inventory without a setting. */
const DEFAULT_ENDS = {
  inventorySpaces: ["MATERIALS", "METHODS", "STORAGE", "STOCK_CATALOG"],
  inventorySpacesReadOnly: ["ELN_SETTINGS", "STOCK_ORDERS", "PUBLICATIONS"],
};

type SettingKey = keyof typeof DEFAULT_ENDS;

const SETTINGS = dto("sample.fetchoptions.SampleFetchOptions", {
  properties: PROPERTIES,
  space: dto("space.fetchoptions.SpaceFetchOptions"),
});

/** An administrator can write anything into the JSON of the settings. */
function parseSettings(json: unknown): Partial<Record<SettingKey, unknown>> {
  if (typeof json !== "string") return {};
  try {
    const settings: unknown = JSON.parse(json);
    return typeof settings === "object" && settings !== null ? settings : {};
  } catch {
    return {};
  }
}

/**
 * Loads which spaces belong to the inventory, from the settings of the
 * openBIS ELN. Those of all groups count together. Its defaults apply to a
 * setting nobody saved, and if the user may not see the settings.
 *
 * @returns Whether the space with a code belongs to the inventory
 */
export async function fetchInventorySpaces(
  session: OpenbisSession,
): Promise<(spaceCode: string) => boolean> {
  const result = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [objects(withObjectType("GENERAL_ELN_SETTINGS")), SETTINGS],
  );
  const reader = createDtoReader(result);
  const settings = result.objects
    .map((ref) => reader.read(ref))
    // As the ELN does: anyone could create such an object in another space.
    .filter(
      ({ space }) =>
        space !== null && reader.read(space).code.endsWith("ELN_SETTINGS"),
    )
    .map(({ properties }) =>
      parseSettings(properties?.$ELN_SETTINGS ?? properties?.ELN_SETTINGS),
    );

  const rules = (Object.keys(DEFAULT_ENDS) as SettingKey[]).map((key) => {
    const saved = settings.map((s) => s[key]).filter((v) => Array.isArray(v));
    const codes = new Set<unknown>(saved.flat());
    return saved.length > 0
      ? (code: string) => codes.has(code)
      : (code: string) => DEFAULT_ENDS[key].some((end) => code.endsWith(end));
  });
  return (code) => rules.some((isInventory) => isInventory(code));
}
