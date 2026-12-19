import type { Decorator, Preview } from "@storybook/nextjs-vite";
// Same global styles as src/app/layout.tsx
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import { MantineProvider } from "@mantine/core";
import MockDate from "mockdate";
import { createElement } from "react";
import { theme } from "../src/app/styles/theme";

type ColorScheme = "light" | "dark";

/**
 * Fixed "now" for every story, so relative dates ("modified 1 month ago")
 * render the same on every run and in visual diffs.
 */
const STORYBOOK_NOW = "2026-03-01T12:00:00Z";

/**
 * Wraps every story in the app's MantineProvider so components render with
 * the same theme as in Next.js. The color scheme follows the toolbar global.
 */
const withMantine: Decorator = (Story, context) => {
  const scheme: ColorScheme =
    context.globals.theme === "dark" ? "dark" : "light";
  return createElement(
    MantineProvider,
    { theme, forceColorScheme: scheme },
    createElement(Story),
  );
};

const preview: Preview = {
  decorators: [withMantine],
  beforeEach() {
    MockDate.set(STORYBOOK_NOW);
    return () => MockDate.reset();
  },
  globalTypes: {
    theme: {
      description: "Mantine color scheme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  parameters: {
    layout: "padded",
    docs: {
      // No "Show code" panel: the generated snippet cannot resolve args built
      // with function calls (`...rawToFieldState(codec, raw)`) and reports
      // "Incomplete code snippet" on every interactive example. The story
      // files are the source of truth.
      canvas: { sourceState: "none" },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: "todo",
    },
  },
  tags: ["autodocs"],
};

export default preview;
