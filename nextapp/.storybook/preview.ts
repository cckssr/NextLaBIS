import type { Decorator, Preview } from "@storybook/nextjs-vite";
// Same global styles as src/app/layout.tsx
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/dropzone/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/tiptap/styles.css";
import { notifications, Notifications } from "@mantine/notifications";
import MockDate from "mockdate";
import { createElement } from "react";
import "./preview.css";
import { ThemeProvider } from "../src/app/styles/theme-provider.client";
import { DisplayLocaleProvider } from "../src/lib/properties/format/displayLocaleContext";
import { DisplayTimeZoneProvider } from "../src/lib/properties/format/displayTimeZoneContext";

type ColorScheme = "light" | "dark";

/**
 * Fixed "now" for every story, so relative dates ("modified 1 month ago")
 * render the same on every run and in visual diffs.
 */
const STORYBOOK_NOW = "2026-03-01T12:00:00Z";

/**
 * Wraps every story in the app's ThemeProvider so components render with
 * the same theme as in Next.js. The color scheme follows the toolbar global,
 * and `parameters.brand` is what an operator would have set.
 */
const withMantine: Decorator = (Story, context) => {
  const scheme: ColorScheme =
    context.globals.theme === "dark" ? "dark" : "light";
  return createElement(
    ThemeProvider,
    { forceColorScheme: scheme, brand: context.parameters.brand },
    createElement(Story),
    // Once per page: the docs show many stories at the same time.
    context.viewMode === "docs" ? null : createElement(Notifications),
  );
};

/**
 * Display locale of property values, from the toolbar global. The app
 * follows the browser language; stories pin it with `globals.locale`.
 */
const withDisplayLocale: Decorator = (Story, context) =>
  createElement(DisplayLocaleProvider, {
    locale: String(context.globals.locale ?? "en-US"),
    children: createElement(Story),
  });

/**
 * Time zone of TIMESTAMP values, from the toolbar global. The app follows the
 * browser; stories pin it, so they render the same on every machine.
 */
const withDisplayTimeZone: Decorator = (Story, context) =>
  createElement(DisplayTimeZoneProvider, {
    timeZone: String(context.globals.timeZone ?? "Europe/Berlin"),
    children: createElement(Story),
  });

const preview: Preview = {
  decorators: [withDisplayTimeZone, withDisplayLocale, withMantine],
  beforeEach() {
    MockDate.set(STORYBOOK_NOW);
    notifications.clean();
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
    locale: {
      description: "Display locale of property values",
      toolbar: {
        title: "Locale",
        icon: "globe",
        items: [
          { value: "en-US", title: "English (US)" },
          { value: "de-DE", title: "Deutsch" },
        ],
        dynamicTitle: true,
      },
    },
    timeZone: {
      description: "Time zone of TIMESTAMP values",
      toolbar: {
        title: "Time zone",
        icon: "time",
        items: ["Europe/Berlin", "America/New_York", "Asia/Kolkata", "UTC"],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
    locale: "en-US",
    timeZone: "Europe/Berlin",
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
