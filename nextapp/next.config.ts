import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import path from "path";

import packageJson from "./package.json";

export default function getConfig(phase: string): NextConfig {
  const isBuild = phase === PHASE_PRODUCTION_BUILD;
  return {
    // A folder that runs without node_modules, see scripts/complete-build.mjs.
    output: "standalone",
    // Needs no sharp, which scripts/complete-build.mjs leaves out.
    images: { unoptimized: true },
    // After an upgrade, tabs that are still open load the page anew instead of
    // asking for files of the old version. Next.js allows no dots in it.
    deploymentId: isBuild
      ? packageJson.version.replace(/[^\w-]/g, "-")
      : undefined,
    turbopack: {
      root: path.resolve(__dirname),
      // Mock data is only for development.
      resolveAlias: isBuild
        ? { "@/lib/mocks/*": "./scripts/noMockData.cjs" }
        : {},
    },
  };
}
