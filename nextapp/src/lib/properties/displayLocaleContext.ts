"use client";

import {
  createContext,
  createElement,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { DEFAULT_DISPLAY_LOCALE, resolveDisplayLocale } from "./displayLocale";

/** An explicit locale (Storybook, tests); `null` means "follow the browser". */
const DisplayLocaleContext = createContext<string | null>(null);

/**
 * Pins the display locale for every property field below it, e.g. in
 * Storybook. Without a provider, fields follow the browser language.
 */
export function DisplayLocaleProvider({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  return createElement(
    DisplayLocaleContext.Provider,
    { value: locale },
    children,
  );
}

function subscribe(onChange: () => void) {
  window.addEventListener("languagechange", onChange);
  return () => window.removeEventListener("languagechange", onChange);
}

const browserLocale = () => resolveDisplayLocale(navigator.languages);
const serverLocale = () => DEFAULT_DISPLAY_LOCALE;

/**
 * The display locale of property values. The server and the first client
 * render use `DEFAULT_DISPLAY_LOCALE`, so hydration matches; right after,
 * the client switches to the browser language (and follows changes of it).
 */
export function useDisplayLocale(): string {
  const pinned = useContext(DisplayLocaleContext);
  const browser = useSyncExternalStore(subscribe, browserLocale, serverLocale);
  return pinned ?? browser;
}
