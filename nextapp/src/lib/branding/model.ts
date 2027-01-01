/** The colours of one scheme, all as hex values. */
export interface BrandShades {
  /** Filled area, e.g. the main button. */
  filled: string;
  filledHover: string;
  /** Text on the filled area: black or white. */
  onFilled: string;
  /** Soft background, e.g. of the active menu entry. */
  tint: string;
  tintHover: string;
  /** Readable on the page and on both tints. */
  text: string;
}

/** Everything the theme needs of one brand colour. */
export interface BrandColor {
  /** Ten shades from light to dark, as Mantine expects them. */
  palette: string[];
  light: BrandShades;
  dark: BrandShades;
}

/** The part of the look that `theme.json` can change. Missing: the default. */
export interface BrandTheme {
  /** Main action, i.e. filled buttons. */
  action?: BrandColor;
  /** Marks what is selected, active, or focused. */
  accent?: BrandColor;
  fontFamily?: string;
  headingFontFamily?: string;
  /** Corners; a radius of the theme, or 0. */
  radius?: "xs" | "sm" | "md" | "lg" | "xl" | 0;
}
