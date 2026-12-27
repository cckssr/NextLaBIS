"use client";
import {
  defaultVariantColorsResolver,
  MantineProvider,
  type CSSVariablesResolver,
  type MantineProviderProps,
  type VariantColorsResolver,
} from "@mantine/core";
import { theme } from "./theme";

/** The darkest shade of a palette, darker still. */
const darkened = (color: string) =>
  `color-mix(in srgb, var(--mantine-color-${color}-9) 75%, black)`;

/**
 * Colours that reach the WCAG AA contrast of 4.5 : 1, also for small text.
 *
 * Text on the body and on light grey surfaces. Mantine's defaults (dimmed:
 * gray-6, error: red-6 in light, red-8 in dark) reach 3.3 to 3.4 : 1.
 *
 * | Text colour | Light               | Dark                |
 * | ----------- | ------------------- | ------------------- |
 * | dimmed      | #616971 (5.6 : 1)   | #a6a6a6 (6.4 : 1)   |
 * | danger      | danger-7 (5.7 : 1)  | danger-3 (5.5 : 1)  |
 * | warning     | warning-9 (4.9 : 1) | warning-4 (7.6 : 1) |
 *
 * Mantine shows the errors of its inputs in `error`, which is `danger` here.
 *
 * Contrast measured on the body colour (white, dark-7). Dimmed text keeps
 * 4.5 : 1 on the highlighted option of a list (gray-2, dark-5).
 *
 * Variants of the colours that components use:
 *
 * - `light` (text on shade 1, on hover shade 2): shade 9 of warning, success,
 *   and teal is too light there, so it is darkened.
 * - `filled` with the primary colour: white text needs shade 7 instead of 6.
 * - `outline` is text on the body, so it needs a darker shade as well, and
 *   danger a lighter one in the dark scheme.
 *
 * The Storybook page App/Theme shows all colours with their contrast.
 */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    // 3.3 : 1 on white; WCAG asks for 3 : 1.
    "--app-input-border": "var(--mantine-color-gray-6)",
    "--app-input-focus": "var(--mantine-primary-color-filled)",
    // Links without `Anchor`, e.g. in the rich text editor.
    "--mantine-color-anchor": "var(--mantine-color-text)",
    "--mantine-color-dimmed": "#616971",
    // Mantine's placeholders only reach 2 : 1.
    "--mantine-color-placeholder": "var(--mantine-color-dimmed)",
    "--mantine-color-danger-text": "var(--mantine-color-danger-7)",
    "--mantine-color-warning-text": "var(--mantine-color-warning-9)",
    "--mantine-color-error": "var(--mantine-color-danger-text)",
    "--mantine-color-warning-light-color": darkened("warning"),
    "--mantine-color-success-light-color": darkened("success"),
    "--mantine-color-teal-light-color": darkened("teal"),
    "--mantine-color-primary-filled": "var(--mantine-color-primary-7)",
    "--mantine-color-primary-filled-hover": "var(--mantine-color-primary-8)",
    "--mantine-color-gray-outline": "var(--mantine-color-gray-7)",
    "--mantine-color-primary-outline": "var(--mantine-color-primary-7)",
    "--mantine-color-warning-outline": "var(--mantine-color-warning-text)",
    "--mantine-color-success-outline": darkened("success"),
    "--mantine-color-teal-outline": darkened("teal"),
  },
  dark: {
    // 3.5 : 1 on an input, 4 : 1 on the body.
    "--app-input-border": "var(--mantine-color-dark-2)",
    "--app-input-focus": "var(--mantine-color-dark-0)",
    "--mantine-color-anchor": "var(--mantine-color-text)",
    "--mantine-color-dimmed": "#a6a6a6",
    "--mantine-color-placeholder": "var(--mantine-color-dimmed)",
    "--mantine-color-danger-text": "var(--mantine-color-danger-3)",
    "--mantine-color-danger-outline": "var(--mantine-color-danger-text)",
    "--mantine-color-error": "var(--mantine-color-danger-text)",
    // The main action is light here, the counterpart of black in light mode;
    // a grey between them looks disabled.
    "--mantine-color-action-filled": "var(--mantine-color-action-1)",
    "--mantine-color-action-filled-hover": "var(--mantine-color-action-2)",
    // Selected entries, e.g. in "On this page"; shade 9 of primary is black.
    // The avatar uses gray, with the same problem.
    "--mantine-color-gray-light": "var(--mantine-color-dark-5)",
    "--mantine-color-gray-light-hover": "var(--mantine-color-dark-4)",
    "--mantine-color-primary-light": "var(--mantine-color-dark-5)",
    "--mantine-color-primary-light-hover": "var(--mantine-color-dark-4)",
  },
});

/** Dark text on the light buttons of the main action in the dark scheme. */
const variantColorResolver: VariantColorsResolver = (input) => {
  const colors = defaultVariantColorsResolver(input);
  return input.variant === "filled" && input.color === "action"
    ? {
        ...colors,
        color:
          "light-dark(var(--mantine-color-white), var(--mantine-color-black))",
      }
    : colors;
};

/** The theme with its function, which `theme.ts` cannot hold. */
const themeWithResolver = { ...theme, variantColorResolver };

/** Props of {@link ThemeProvider}: those of MantineProvider without the theme. */
export type ThemeProviderProps = Omit<
  MantineProviderProps,
  "theme" | "cssVariablesResolver"
>;

/**
 * MantineProvider with the app theme and the readable text colours above.
 *
 * Server/Client:
 * - Client Component: the resolvers are functions, which a Server Component
 *   (the root layout) cannot pass to MantineProvider.
 * - Used by the root layout and by `.storybook/preview.ts`, so the app and
 *   the stories render with the same theme.
 */
export function ThemeProvider(props: ThemeProviderProps) {
  return (
    <MantineProvider
      {...props}
      theme={themeWithResolver}
      cssVariablesResolver={cssVariablesResolver}
    />
  );
}
