import {
  createBrandColor,
  hexToRgb,
  isHexColor,
  type BrandColorOptions,
} from "./createBrandColor";
import type { BrandTheme } from "./model";

/** Version of the format. It changes only with a major version of the app. */
const VERSION = 1;

const KEYS = [
  "version",
  "colors",
  "fontFamily",
  "headingFontFamily",
  "radius",
];
const RADII = ["xs", "sm", "md", "lg", "xl"] as const;

/** Letters, digits, and what a list of font names needs; nothing that ends a CSS value. */
const FONT_FAMILY = /^[\p{L}\p{N}\s,"'._-]+$/u;

export interface ParsedThemeFile {
  theme: BrandTheme;
  /** What was ignored or is unwise, for the log of the server. */
  problems: string[];
}

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Red like the colour of errors: hue within 20 degrees of red, not greyish. */
function isRed(hex: string): boolean {
  const [red, green, blue] = hexToRgb(hex);
  const range = red - Math.min(green, blue);
  return (
    red > Math.max(green, blue) &&
    range / red > 0.5 &&
    Math.abs(green - blue) / range < 1 / 3
  );
}

/**
 * Reads the text of `theme.json`. Never throws: a mistake in the file must
 * not take the app down, so invalid values are left out and reported.
 */
export function parseThemeFile(text: string): ParsedThemeFile {
  const problems: string[] = [];
  const theme: BrandTheme = {};

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { theme, problems: [`not valid JSON: ${(error as Error).message}`] };
  }
  if (!isObject(json)) return { theme, problems: ["not a JSON object"] };

  function reportUnknown(object: Json, known: readonly string[], path = "") {
    for (const key of Object.keys(object))
      if (!known.includes(key)) problems.push(`unknown entry "${path}${key}"`);
  }

  function readColor(value: unknown, name: string) {
    if (value === undefined) return undefined;
    const { light, dark } = isObject(value)
      ? (value as Partial<BrandColorOptions>)
      : { light: value, dark: undefined };
    if (isObject(value))
      reportUnknown(value, ["light", "dark"], `colors.${name}.`);
    if (!isHexColor(light) || (dark !== undefined && !isHexColor(dark))) {
      problems.push(
        `"colors.${name}" must be a colour such as "#0b6e6e", or { "light": …, "dark": … }`,
      );
      return undefined;
    }
    return { light, dark };
  }

  function readFont(name: "fontFamily" | "headingFontFamily") {
    const value = (json as Json)[name];
    if (value === undefined) return undefined;
    if (typeof value === "string" && FONT_FAMILY.test(value)) return value;
    problems.push(`"${name}" must be a list of fonts such as "Nunito, serif"`);
    return undefined;
  }

  reportUnknown(json, KEYS);
  if (json.version !== VERSION)
    problems.push(`"version" must be ${VERSION}; read as version ${VERSION}`);

  if (isObject(json.colors)) {
    reportUnknown(json.colors, ["action", "accent"], "colors.");
    const action = readColor(json.colors.action, "action");
    const accent = readColor(json.colors.accent, "accent");
    if (action) {
      theme.action = createBrandColor(action);
      if (isRed(action.light))
        problems.push(
          '"colors.action" is red: the main button looks like deleting or an error',
        );
    }
    if (accent)
      theme.accent = createBrandColor({ ...accent, hasWhiteMarks: true });
  } else if (json.colors !== undefined) {
    problems.push('"colors" must be an object');
  }

  const fontFamily = readFont("fontFamily");
  const headingFontFamily = readFont("headingFontFamily") ?? fontFamily;
  if (fontFamily) theme.fontFamily = fontFamily;
  if (headingFontFamily) theme.headingFontFamily = headingFontFamily;

  const radius = RADII.find((name) => name === json.radius);
  if (radius) theme.radius = radius;
  else if (json.radius === "none") theme.radius = 0;
  else if (json.radius !== undefined)
    problems.push(`"radius" must be one of none, ${RADII.join(", ")}`);

  return { theme, problems };
}
