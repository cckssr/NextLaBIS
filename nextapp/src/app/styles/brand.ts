import {
  mergeThemeOverrides,
  type MantineColorsTuple,
  type MantineThemeOverride,
} from "@mantine/core";

import type { BrandColor, BrandTheme } from "@/lib/branding/model";

/** Palettes that a brand replaces, by the name of the colour in `theme.json`. */
const PALETTES = { action: "action", accent: "primary" } as const;

type ColorName = keyof typeof PALETTES;

const COLOR_NAMES = Object.keys(PALETTES) as ColorName[];

/** Only what the operator has set, so changes of the app theme still arrive. */
export function applyBrand(
  theme: MantineThemeOverride,
  brand: BrandTheme,
): MantineThemeOverride {
  const { fontFamily, headingFontFamily, radius } = brand;
  const colors: Record<string, MantineColorsTuple> = {};
  for (const name of COLOR_NAMES) {
    const color = brand[name];
    if (color)
      colors[PALETTES[name]] = color.palette as unknown as MantineColorsTuple;
  }
  return mergeThemeOverrides(theme, {
    colors,
    ...(fontFamily && { fontFamily }),
    ...(headingFontFamily && { headings: { fontFamily: headingFontFamily } }),
    ...(radius !== undefined && { defaultRadius: radius }),
  });
}

function getColorVariables(
  name: ColorName,
  color: BrandColor,
  scheme: "light" | "dark",
): Record<string, string> {
  const shades = color[scheme];
  const prefix = `--mantine-color-${PALETTES[name]}`;
  return {
    [`${prefix}-filled`]: shades.filled,
    [`${prefix}-filled-hover`]: shades.filledHover,
    [`${prefix}-light`]: shades.tint,
    [`${prefix}-light-hover`]: shades.tintHover,
    [`${prefix}-light-color`]: shades.text,
    [`${prefix}-outline`]: shades.text,
    [`${prefix}-text`]: shades.text,
    ...(name === "action" && { "--app-action-contrast": shades.onFilled }),
  };
}

/** CSS variables of the brand colours; they replace those of the app theme. */
export function getBrandVariables(brand: BrandTheme) {
  const getScheme = (scheme: "light" | "dark") =>
    Object.assign(
      {},
      ...COLOR_NAMES.map((name) => {
        const color = brand[name];
        return color ? getColorVariables(name, color, scheme) : {};
      }),
    ) as Record<string, string>;
  return { light: getScheme("light"), dark: getScheme("dark") };
}
