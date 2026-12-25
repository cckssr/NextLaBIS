"use client";
import {
  MantineProvider,
  type CSSVariablesResolver,
  type MantineProviderProps,
} from "@mantine/core";
import { theme } from "./theme";

/**
 * Text colours that reach the WCAG AA contrast of 4.5 : 1 on the body and on
 * light grey surfaces, also at small sizes. Mantine's defaults (dimmed:
 * gray-6, error: red-6 in light, red-8 in dark) reach 3.3 to 3.4 : 1.
 *
 * | Text colour | Light               | Dark                |
 * | ----------- | ------------------- | ------------------- |
 * | dimmed      | #666e76 (5.2 : 1)   | #a6a6a6 (6.4 : 1)   |
 * | danger      | danger-7 (5.7 : 1)  | danger-3 (5.5 : 1)  |
 * | warning     | warning-9 (4.9 : 1) | warning-4 (7.6 : 1) |
 *
 * Mantine shows the errors of its inputs in `error`, which is `danger` here.
 *
 * Contrast measured on the body colour (white, dark-7). Dimmed text keeps
 * 4.5 : 1 on the hover grey of both schemes (gray-0, dark-5).
 */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    "--mantine-color-dimmed": "#666e76",
    "--mantine-color-danger-text": "var(--mantine-color-danger-7)",
    "--mantine-color-warning-text": "var(--mantine-color-warning-9)",
    "--mantine-color-error": "var(--mantine-color-danger-text)",
  },
  dark: {
    "--mantine-color-dimmed": "#a6a6a6",
    "--mantine-color-danger-text": "var(--mantine-color-danger-3)",
    "--mantine-color-error": "var(--mantine-color-danger-text)",
  },
});

/** Props of {@link ThemeProvider}: those of MantineProvider without the theme. */
export type ThemeProviderProps = Omit<
  MantineProviderProps,
  "theme" | "cssVariablesResolver"
>;

/**
 * MantineProvider with the app theme and the readable text colours above.
 *
 * Server/Client:
 * - Client Component: `cssVariablesResolver` is a function, which a Server
 *   Component (the root layout) cannot pass to MantineProvider.
 * - Used by the root layout and by `.storybook/preview.ts`, so the app and
 *   the stories render with the same theme.
 */
export function ThemeProvider(props: ThemeProviderProps) {
  return (
    <MantineProvider
      {...props}
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
    />
  );
}
