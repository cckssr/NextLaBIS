import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [
    "@chromatic-com/storybook",
    "@storybook/addon-vitest",
    "@storybook/addon-a11y",
    "@storybook/addon-docs",
    "@storybook/addon-themes",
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
    return viteConfig;
  },
};
export default config;
