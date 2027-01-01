"use client";

import { Spoiler, useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import type { ReactNode } from "react";

export interface SmallScreenSpoilerProps {
  /** Label of the property; names the collapsed part for screen readers. */
  label: string;
  /** A value that can be many lines long. */
  children: ReactNode;
}

/** Height after which a long value collapses (about 8 lines of text). */
const COLLAPSED_HEIGHT = 160;

/**
 * Collapses a long value behind "Show more" on small screens (below the `sm`
 * breakpoint), where it would push all other fields away. Larger screens
 * show it in full. For fields with long text (MULTILINE_VARCHAR, XML).
 */
export function SmallScreenSpoiler({
  label,
  children,
}: SmallScreenSpoilerProps) {
  const theme = useMantineTheme();
  const isSmallScreen = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);
  if (!isSmallScreen) return children;
  return (
    <Spoiler
      maxHeight={COLLAPSED_HEIGHT}
      showLabel="Show more"
      hideLabel="Show less"
      attributes={{ content: { "aria-label": `Value of ${label}` } }}
    >
      {children}
    </Spoiler>
  );
}
