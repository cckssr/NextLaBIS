import type { BrandFont } from "./model";

/** CSS that makes the fonts known. Their names come from checked file names. */
export function createFontFaces(fonts: readonly BrandFont[]): string {
  return fonts
    .map(
      ({ family, weight, style, url }) =>
        `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};font-display:swap;src:url("${url}") format("woff2")}`,
    )
    .join("\n");
}
