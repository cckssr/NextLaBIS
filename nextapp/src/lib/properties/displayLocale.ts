/**
 * The locale property values are displayed in (decimal separator, date
 * format). Input always accepts both "." and "," and ISO dates, whatever the
 * locale; only view mode follows it. Decisions in the Storybook page
 * "Properties/Introduction", section Display locale.
 */

/** Used on the server, and when the browser names no supported language. */
export const DEFAULT_DISPLAY_LOCALE = "en-US";

/**
 * Picks the display locale from the browser's preferred languages
 * (`navigator.languages`): the first one `Intl` supports, else the default.
 */
export function resolveDisplayLocale(languages: readonly string[]): string {
  for (const tag of languages) {
    try {
      const [supported] = Intl.NumberFormat.supportedLocalesOf(tag);
      if (supported) return supported;
    } catch {
      // Malformed tag: try the next one.
    }
  }
  return DEFAULT_DISPLAY_LOCALE;
}

/** Decimal separator of a locale, e.g. "," for "de-DE", "." for "en-US". */
export function decimalSeparator(locale: string): string {
  return (
    new Intl.NumberFormat(locale)
      .formatToParts(1.5)
      .find((part) => part.type === "decimal")?.value ?? "."
  );
}
