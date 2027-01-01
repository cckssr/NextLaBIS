import { useCallback, useEffect, useRef, useState } from "react";

/** The link that would leave the page, if the click is one. */
function findLeavingLink(event: MouseEvent): HTMLAnchorElement | null {
  const opensElsewhere =
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey;
  if (opensElsewhere || !(event.target instanceof Element)) return null;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  // The browser itself asks before it opens another site.
  if (link.origin !== location.origin) return null;
  const samePage =
    link.pathname === location.pathname && link.search === location.search;
  return samePage ? null : link;
}

/**
 * Stops the user from leaving the page while `active`.
 *
 * - Links inside the app and the browser's back and forward buttons wait until
 *   `leave` is called.
 * - Reloading, closing the tab, and other sites: the browser asks with its own
 *   dialog, whose text cannot be changed.
 *
 * With `allowInsideApp` only the browser's own dialog is left.
 *
 * Next.js cannot block a navigation, so this listens to the browser. It does
 * not see `router.push`: use links for navigation. Browsers without the
 * Navigation API go back without asking.
 */
export function useLeaveGuard(
  active: boolean,
  { allowInsideApp }: { allowInsideApp: boolean },
) {
  // Goes on with the stopped navigation.
  const [proceed, setProceed] = useState<(() => void) | null>(null);
  const allowedLink = useRef<HTMLAnchorElement | null>(null);
  const allowedEntry = useRef<string | null>(null);

  useEffect(() => {
    if (!active) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    function handleClick(event: MouseEvent) {
      const link = findLeavingLink(event);
      if (!link || link === allowedLink.current) return;
      event.preventDefault();
      event.stopPropagation();
      setProceed(() => () => {
        allowedLink.current = link;
        link.click();
        allowedLink.current = null;
      });
    }

    function handleNavigate(event: NavigateEvent) {
      const { key } = event.destination;
      if (
        event.navigationType !== "traverse" ||
        !event.cancelable ||
        event.hashChange ||
        key === allowedEntry.current
      ) {
        return;
      }
      event.preventDefault();
      setProceed(() => () => {
        allowedEntry.current = key;
        window.navigation.traverseTo(key);
      });
    }

    const navigation = "navigation" in window ? window.navigation : null;
    window.addEventListener("beforeunload", handleBeforeUnload);
    if (allowInsideApp) {
      return () =>
        window.removeEventListener("beforeunload", handleBeforeUnload);
    }
    // Before the click reaches the link component.
    document.addEventListener("click", handleClick, { capture: true });
    navigation?.addEventListener("navigate", handleNavigate);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleClick, { capture: true });
      navigation?.removeEventListener("navigate", handleNavigate);
    };
  }, [active, allowInsideApp]);

  const stay = useCallback(() => setProceed(null), []);
  const leave = useCallback(() => {
    setProceed(null);
    proceed?.();
  }, [proceed]);

  return { asking: active && proceed !== null, stay, leave };
}
