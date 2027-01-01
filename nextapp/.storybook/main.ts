import path from "node:path";
import { fileURLToPath } from "node:url";

import type { StorybookConfig } from "@storybook/nextjs-vite";
import type { Alias, AliasOptions } from "vite";
import remarkGfm from "remark-gfm";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  // Order of the sidebar: from the app frame to its parts. Areas and groups
  // that are not listed follow in alphabetical order.
  storySorts: [
    {
      method: "alphabetical",
      order: [
        "App",
        "Shell",
        ["AppShellContent", "Header", "Tabs", "Navigation"],
        "Dashboard",
        "Search",
        "Entities",
        ["Page", "Actions", "Tables", "Relations", "History", "Create"],
        "Properties",
        ["Introduction", "Fields", "Form", "Building blocks"],
        "Settings",
        "Shared",
        ["EntityEdit"],
      ],
    },
  ],
  addons: [
    "@chromatic-com/storybook",
    "@storybook/addon-vitest",
    "@storybook/addon-a11y",
    {
      name: "@storybook/addon-docs",
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            // GitHub-flavored Markdown: tables, task lists, strikethrough
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
  ],
  framework: "@storybook/nextjs-vite",
  staticDirs: ["../public"],
  viteFinal: (viteConfig) => {
    // Mantine and Next ship "use client" directives; Vite drops them when
    // bundling (harmless in Storybook) and would log one warning per file.
    viteConfig.build ??= {};
    viteConfig.build.rollupOptions ??= {};
    const previousOnWarn = viteConfig.build.rollupOptions.onwarn;
    viteConfig.build.rollupOptions.onwarn = (warning, defaultHandler) => {
      if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
      if (previousOnWarn) previousOnWarn(warning, defaultHandler);
      else defaultHandler(warning);
    };
    // The framework resolves `@/` from tsconfig.json, which excludes story
    // files, so stories need the alias set explicitly.
    viteConfig.resolve ??= {};
    viteConfig.resolve.alias = [
      ...normalizeAlias(viteConfig.resolve.alias),
      { find: /^@\//, replacement: `${path.join(dirname, "../src")}/` },
    ];
    return viteConfig;
  },
};
/** Vite accepts aliases as an object or an array; return the array form. */
function normalizeAlias(alias: AliasOptions | undefined): Alias[] {
  if (!alias) return [];
  if (Array.isArray(alias)) return alias;
  return Object.entries(alias).map(([find, replacement]) => ({
    find,
    replacement,
  }));
}

export default config;
