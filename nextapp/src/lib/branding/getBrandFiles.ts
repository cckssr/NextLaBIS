import { connection } from "next/server";
import { cache } from "react";

import { getBrandingFolder } from "./getBrandingFolder";
import type { BrandFiles } from "./model";
import { readBrandFiles } from "./readBrandFiles";

/** Logo, icon, fonts, and stylesheet of the operator; read once for each request. */
export const getBrandFiles = cache(async (): Promise<BrandFiles> => {
  await connection();
  const folder = getBrandingFolder();
  return folder ? readBrandFiles(folder) : { fonts: [] };
});
