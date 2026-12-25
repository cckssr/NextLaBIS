"use client";

import { TableOfContents, Text } from "@mantine/core";

export interface EntityPageNavItem {
  /** Id of the heading on the page. */
  id: string;
  title: string;
  count?: number;
  /** Headings within the section, e.g. of the property form. */
  children?: readonly Omit<EntityPageNavItem, "children">[];
}

export interface EntityPageNavProps {
  items: readonly EntityPageNavItem[];
}

/** Below the app header, where a heading ends up after following a link. */
const ACTIVE_OFFSET = 80;

/** Depth of the section headings (`h2`); headings within them are deeper. */
const SECTION_DEPTH = 2;

function label({ title, count }: EntityPageNavItem): string {
  return count === undefined ? title : `${title} (${count})`;
}

/**
 * Links to the sections of an entity page. Marks the section at the top of
 * the window. The links are anchors, so they work before the page is
 * interactive and can be copied.
 */
export function EntityPageNav({ items }: EntityPageNavProps) {
  const headings = items.flatMap((item) => [
    { id: item.id, value: label(item), depth: SECTION_DEPTH },
    ...(item.children ?? []).map((child) => ({
      id: child.id,
      value: label(child),
      depth: SECTION_DEPTH + 1,
    })),
  ]);

  return (
    <nav aria-label="On this page">
      <Text size="sm" fw={500} mb="xs" aria-hidden>
        On this page
      </Text>
      <TableOfContents
        variant="light"
        size="sm"
        minDepthToOffset={SECTION_DEPTH}
        depthOffset={28}
        // Until the headings are read from the page, also on the server.
        initialData={headings}
        scrollSpyOptions={{
          selector: headings
            .map(({ id }) => `[id=${JSON.stringify(id)}]`)
            .join(","),
          offset: ACTIVE_OFFSET,
        }}
        getControlProps={({ active, data }) => ({
          component: "a",
          href: `#${encodeURIComponent(data.id)}`,
          "aria-current": active ? "location" : undefined,
          children: data.value,
          style: { overflowWrap: "anywhere" },
        })}
      />
    </nav>
  );
}
