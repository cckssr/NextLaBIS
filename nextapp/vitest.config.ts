import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";

import { playwright } from "@vitest/browser-playwright";

const dirname =
  typeof __dirname !== "undefined"
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  test: {
    projects: [
      {
        // Pure functions in src/lib, without a browser
        resolve: { alias: { "@": path.join(dirname, "src") } },
        test: {
          name: "unit",
          environment: "node",
          include: ["src/lib/**/*.test.ts", "openbis-seed/**/*.test.ts"],
        },
      },
      {
        // The API adapter against a real openBIS server, see docs/modules/openbis.md
        resolve: { alias: { "@": path.join(dirname, "src") } },
        test: {
          name: "openbis",
          environment: "node",
          include: ["openbis-tests/**/*.test.ts"],
          exclude: [
            "openbis-tests/{saving,creating,uploading,managingFiles,entityActions,movesAndDeletions,history,searchCases,typeFields,typeSettings,vocabularies,access,inventory}.test.ts",
          ],
          // For servers with many objects.
          testTimeout: 300_000,
          hookTimeout: 60_000,
        },
      },
      {
        // They create entities, which the other tests must not see: they run after them
        resolve: { alias: { "@": path.join(dirname, "src") } },
        test: {
          name: "openbis-writing",
          environment: "node",
          include: [
            "openbis-tests/{saving,creating,uploading,managingFiles,entityActions,movesAndDeletions,history,searchCases,typeFields,typeSettings,vocabularies,access,inventory}.test.ts",
          ],
          sequence: { groupOrder: 1 },
          // One file after the other: a space that another one deletes would
          // fail the requests that have just found it.
          fileParallelism: false,
          testTimeout: 300_000,
          hookTimeout: 60_000,
        },
      },
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({ configDir: path.join(dirname, ".storybook") }),
        ],
        // Used by `.storybook/preview.ts`. Found only during the run, it would
        // reload the page and fail the tests that are running.
        optimizeDeps: {
          include: ["@mantine/notifications", "@tiptap/react/menus"],
        },
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            // Optional: set PLAYWRIGHT_BROWSER_CHANNEL=chrome to use the locally
            // installed Google Chrome instead of `npx playwright install` browsers.
            provider: playwright({
              launchOptions: {
                channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL || undefined,
              },
            }),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
