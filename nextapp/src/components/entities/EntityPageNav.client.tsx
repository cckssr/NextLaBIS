"use client";

import { Text } from "@mantine/core";
import { useScrollSpy } from "@mantine/hooks";

import classes from "./EntityPageNav.module.css";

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

/**
 * Links to the sections of an entity page. Marks the section at the top of
 * the window. The links are anchors, so they work before the page is
 * interactive and can be copied.
 */
export function EntityPageNav({ items }: EntityPageNavProps) {
  const ids = items.flatMap((item) => [
    item.id,
    ...(item.children ?? []).map((child) => child.id),
  ]);
  const { active, data } = useScrollSpy({
    selector: ids.map((id) => `[id=${JSON.stringify(id)}]`).join(","),
    offset: ACTIVE_OFFSET,
  });
  const activeId = data[active]?.id;

  function renderLink({ id, title, count }: EntityPageNavItem) {
    return (
      <a
        href={`#${encodeURIComponent(id)}`}
        className={classes.link}
        aria-current={id === activeId ? "location" : undefined}
      >
        {title}
        {count !== undefined && ` (${count})`}
      </a>
    );
  }

  return (
    <nav aria-label="On this page">
      <Text size="sm" fw={500} mb="xs" aria-hidden>
        On this page
      </Text>
      <ul className={classes.list}>
        {items.map((item) => (
          <li key={item.id}>
            {renderLink(item)}
            {item.children && item.children.length > 0 && (
              <ul className={classes.list} data-nested>
                {item.children.map((child) => (
                  <li key={child.id}>{renderLink(child)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
