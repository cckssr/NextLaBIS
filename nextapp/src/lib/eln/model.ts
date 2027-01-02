import type { SpaceUse } from "./inventory";

export interface SpaceWithUse {
  code: string;
  use: SpaceUse;
  /** The ELN needs it where it is. */
  isFixed: boolean;
}

/** What the page about the inventory shows. */
export interface InventorySettings {
  /** All spaces; `null` if the server has no settings of the ELN. */
  spaces: SpaceWithUse[] | null;
}

export type ChangeResult =
  { ok: true } | { ok: false; formError: string; errorCode?: string };
