import type { Decorator, Preview } from "@storybook/nextjs-vite";
import "@mantine/core/styles.css";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { theme } from "../src/app/styles/theme";

type ColorScheme = "light" | "dark";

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
