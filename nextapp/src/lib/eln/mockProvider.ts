// Mock data provider for the settings of the ELN
// This will be replaced with real openBIS API calls in Phase 2

import { revision } from "@/lib/mocks/createdEntities";
import { getMockSpaces } from "@/lib/mocks/mockEntities";
import { labStockContent } from "@/lib/mocks/mockLabStock";
import {
  getSpaceUse,
  planSpaceUse,
  type ElnSettings,
  type SpaceUse,
} from "./inventory";
import type { ChangeResult, InventorySettings } from "./model";

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockElnSettings?: ElnSettings[];
};

const readSettings = () =>
  (holder.mockElnSettings ??= [
    {
      id: "20260101000000000-1",
      group: "",
      values: {
        inventorySpaces: [labStockContent.space.code],
        inventorySpacesReadOnly: [],
      },
    },
  ]);

const save = (changed: readonly ElnSettings[]) => {
  holder.mockElnSettings = readSettings().map(
    (entry) => changed.find(({ id }) => id === entry.id) ?? entry,
  );
  revision.changes++;
};

export const getSpaceUseMock = (code: string): SpaceUse =>
  getSpaceUse(readSettings())(code);

export const getInventoryMock = (): InventorySettings => ({
  spaces: getMockSpaces()
    .map(({ code }) => ({ code, use: getSpaceUseMock(code), isFixed: false }))
    .sort((a, b) => a.code.localeCompare(b.code)),
});

/** Moves a space; it stays there until the server restarts. */
export function setSpaceUseMock(code: string, use: SpaceUse): ChangeResult {
  save(planSpaceUse(readSettings(), [], code, use) ?? []);
  return { ok: true };
}
