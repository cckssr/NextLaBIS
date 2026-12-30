import { connection } from "next/server";

import type { BrandTheme } from "./model";
import { readThemeFile } from "./readThemeFile";

/**
 * The look that the operator of this server has set. Read at every request,
 * so a change needs neither a build nor a restart. See
 * `docs/modules/branding.md`.
 */
export async function getBrandTheme(): Promise<BrandTheme> {
  await connection();
  const folder = process.env.BRANDING_DIR?.trim();
  return folder ? readThemeFile(folder) : {};
}
