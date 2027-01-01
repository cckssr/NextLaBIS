"use client";

import {
  createContext,
  createElement,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";

/** Used on the server, which does not know the zone of the user. */
export const DEFAULT_DISPLAY_TIME_ZONE = "UTC";

/** An explicit zone (Storybook, tests); `null` means "follow the browser". */
const DisplayTimeZoneContext = createContext<string | null>(null);

/**
 * Pins the time zone of every TIMESTAMP field below it, e.g. in Storybook.
 * Without a provider, fields follow the time zone of the browser.
 */
export function DisplayTimeZoneProvider({
  timeZone,
  children,
}: {
  timeZone: string;
  children: ReactNode;
}) {
  return createElement(
    DisplayTimeZoneContext.Provider,
    { value: timeZone },
    children,
  );
}

/** Browsers report no zone change; the next render picks it up. */
const subscribe = () => () => {};
const browserTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_DISPLAY_TIME_ZONE;
const serverTimeZone = () => DEFAULT_DISPLAY_TIME_ZONE;

/**
 * The time zone (IANA name) in which timestamps are shown and read. The
 * server and the first client render use `DEFAULT_DISPLAY_TIME_ZONE`, so
 * hydration matches; right after, the client switches to the browser's zone.
 */
export function useDisplayTimeZone(): string {
  const pinned = useContext(DisplayTimeZoneContext);
  const browser = useSyncExternalStore(
    subscribe,
    browserTimeZone,
    serverTimeZone,
  );
  return pinned ?? browser;
}
