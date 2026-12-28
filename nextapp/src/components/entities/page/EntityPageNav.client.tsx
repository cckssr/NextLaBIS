"use client";

import { TableOfContents, Text } from "@mantine/core";
import { useEffect, useRef } from "react";

import {
  onSectionToggle,
  revealInSections,
} from "@/components/shared/CollapsibleSection/sectionEvents";

export interface EntityPageNavItem {
  /** Id of the heading on the page. */
  id: string;
  title: string;
  count?: number;
  /** Not on the page at first; gets its link once the heading is there. */
  hidden?: boolean;
  /** Headings within the section, e.g. of the property form. */
  children?: readonly Omit<EntityPageNavItem, "children">[];
}

export interface EntityPageNavProps {
  items: readonly EntityPageNavItem[];
}

/**
 * Below the app header with its tabs and the sticky header, where a heading
 * ends up after following a link.
 */
const ACTIVE_OFFSET = 160;

/** Depth of the section headings (`h2`); headings within them are deeper. */
const SECTION_DEPTH = 2;

function label({ title, count }: EntityPageNavItem): string {
  return count === undefined ? title : `${title} (${count})`;
}

/**
 * Links to the sections of an entity page. Marks the section at the top of
 * the window. The links are anchors, so they work before the page is
 * interactive and can be copied. A link opens its section if it is collapsed;
 * headings that are not on the page or inside a collapsed section are left out.
 */
export function EntityPageNav({ items }: EntityPageNavProps) {
  const headings = items.flatMap((item) => [
    { ...item, depth: SECTION_DEPTH },
    ...(item.children ?? []).map((child) => ({
      ...child,
      depth: SECTION_DEPTH + 1,
    })),
  ]);

  const reinitializeRef = useRef(() => {});
  useEffect(() => onSectionToggle(() => reinitializeRef.current()), []);

  return (
    <nav aria-label="On this page">
      {/* Caption; the landmark has the same name. */}
      <Text size="sm" fw={500} mb="xs" aria-hidden>
        On this page
      </Text>
      {/* One link per section, and per heading within a section. */}
      <TableOfContents
        variant="light"
        size="sm"
        minDepthToOffset={SECTION_DEPTH}
        depthOffset={28}
        reinitializeRef={reinitializeRef}
        // Until the headings are read from the page, also on the server.
        initialData={headings
          .filter((heading) => !heading.hidden)
          .map((heading) => ({
            id: heading.id,
            value: label(heading),
            depth: heading.depth,
          }))}
        scrollSpyOptions={{
          selector: headings
            // A heading in a collapsed section has no position to compare. While
            // the page streams in, there can also be a hidden second copy of it.
            .map(({ id }) => `[id=${JSON.stringify(id)}]:not([hidden] *)`)
            .join(","),
          offset: ACTIVE_OFFSET,
        }}
        getControlProps={({ active, data }) => ({
          component: "a",
          href: `#${encodeURIComponent(data.id)}`,
          // Before the browser follows the link, so it finds the right place.
          onClick: () => {
            const heading = document.getElementById(data.id);
            if (heading) revealInSections(heading);
          },
          "aria-current": active ? "location" : undefined,
          children: data.value,
          style: { overflowWrap: "anywhere" },
        })}
      />
    </nav>
  );
}
