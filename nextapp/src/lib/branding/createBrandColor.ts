import { getContrast, type Rgb } from "@/lib/utils/contrast";
import type { BrandColor, BrandShades } from "./model";

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
/** Page in the dark scheme, `dark-7` of Mantine. */
const DARK_PAGE: Rgb = [36, 36, 36];

/** WCAG AA for text. */
const TEXT_CONTRAST = 4.5;
/** WCAG AA for parts of the UI without text. */
const AREA_CONTRAST = 3;

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

/** Takes `#rgb` and `#rrggbb`. */
export function hexToRgb(hex: string): Rgb {
  const digits = hex.slice(1);
  const parts =
    digits.length === 3
      ? [...digits].map((digit) => digit + digit)
      : [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)];
  const [red, green, blue] = parts.map((part) => parseInt(part, 16));
  return [red, green, blue];
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** `share` of the other colour, 0 to 1. */
function mix(color: Rgb, other: Rgb, share: number): Rgb {
  const [red, green, blue] = color.map((part, index) =>
    Math.round(part + (other[index] - part) * share),
  );
  return [red, green, blue];
}

/** Moves the colour towards black or white only as far as the contrast needs. */
function withContrast(
  color: Rgb,
  { on, towards, min }: { on: Rgb; towards: Rgb; min: number },
): Rgb {
  for (let share = 0; share < 1; share += 0.02) {
    const mixed = mix(color, towards, share);
    if (getContrast(mixed, on) >= min) return mixed;
  }
  return towards;
}

/** Shades of a filled area; its hover moves away from the colour of the text. */
function fill(color: Rgb) {
  // One of the two always reaches 4.5 : 1.
  const isDark = getContrast(color, WHITE) >= TEXT_CONTRAST;
  return {
    filled: toHex(color),
    filledHover: toHex(mix(color, isDark ? BLACK : WHITE, 0.15)),
    onFilled: toHex(isDark ? WHITE : BLACK),
  };
}

function shadesOnLight(color: Rgb, filled: Rgb): BrandShades {
  const tintHover = mix(color, WHITE, 0.76);
  return {
    ...fill(filled),
    tint: toHex(mix(color, WHITE, 0.87)),
    tintHover: toHex(tintHover),
    text: toHex(
      withContrast(color, { on: tintHover, towards: BLACK, min: TEXT_CONTRAST }),
    ),
  };
}

function shadesOnDark(color: Rgb, filled: Rgb): BrandShades {
  const tintHover = mix(DARK_PAGE, color, 0.25);
  return {
    ...fill(filled),
    tint: toHex(mix(DARK_PAGE, color, 0.15)),
    tintHover: toHex(tintHover),
    text: toHex(
      withContrast(color, { on: tintHover, towards: WHITE, min: TEXT_CONTRAST }),
    ),
  };
}

export interface BrandColorOptions {
  /** Hex value for the light scheme. */
  light: string;
  /** Hex value for the dark scheme. @default light */
  dark?: string;
  /**
   * Mantine draws white marks on the colour, e.g. in checkboxes, so it is
   * darkened until they are visible. Otherwise its text becomes black.
   */
  hasWhiteMarks?: boolean;
}

/**
 * Derives all shades from one or two colours, so that text stays readable
 * whatever the operator chose. Hex values, because Mantine cannot calculate
 * with `color-mix()`.
 */
export function createBrandColor({
  light,
  dark = light,
  hasWhiteMarks = false,
}: BrandColorOptions): BrandColor {
  const base = hexToRgb(light);
  const darkBase = hexToRgb(dark);
  const whiteMarks = { on: WHITE, towards: BLACK, min: TEXT_CONTRAST };

  const filled = hasWhiteMarks ? withContrast(base, whiteMarks) : base;
  const visible = withContrast(darkBase, {
    on: DARK_PAGE,
    towards: WHITE,
    min: AREA_CONTRAST,
  });
  const darkFilled = hasWhiteMarks
    ? withContrast(visible, whiteMarks)
    : visible;

  return {
    palette: [
      ...[0.94, 0.87, 0.76, 0.6, 0.4, 0.2].map((share) =>
        toHex(mix(filled, WHITE, share)),
      ),
      toHex(filled),
      ...[0.15, 0.3, 0.45].map((share) => toHex(mix(filled, BLACK, share))),
    ],
    light: shadesOnLight(base, filled),
    dark: shadesOnDark(visible, darkFilled),
  };
}
