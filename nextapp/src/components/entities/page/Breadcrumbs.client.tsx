"use client";

import { ActionIcon, Anchor, Menu, OverflowList, Text } from "@mantine/core";
import { IconDots } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import type { Crumb } from "@/lib/breadcrumbs/model";
import { labelWithCode } from "@/lib/utils/labelWithCode";
import classes from "./Breadcrumbs.module.css";

export interface BreadcrumbsProps {
  /**
   * Trail from the space down to the current entity, as resolved by
   * `getBreadcrumbs()` in `lib/breadcrumbs/`.
   */
  crumbs: Crumb[];
}

function Separator() {
  return (
    <Text span c="dimmed" className={classes.separator} aria-hidden>
      /
    </Text>
  );
}

/**
 * Breadcrumb trail of an entity page (Space → Project → Collection → Object →
 * Dataset), always in one line. Every level links to its page; the last one is
 * the current page and is not a link.
 *
 * - Levels that do not fit move into a menu at the start, the top ones first:
 *   the level right above the page is needed most.
 * - Long names end with "…"; the tooltip shows them with the code.
 *
 * Client Component: measures the available width; the menu is state.
 *
 * @returns The trail, or null for an empty trail
 */
export function Breadcrumbs({ crumbs }: BreadcrumbsProps) {
  // Kept here, because the menu is rendered anew after every measurement.
  const [menuOpened, setMenuOpened] = useState(false);
  if (crumbs.length === 0) return null;

  function renderCrumb(crumb: Crumb, index: number) {
    const title = labelWithCode(crumb.label, crumb.code);
    // The page itself.
    if (index === crumbs.length - 1) {
      return (
        <Text
          span
          className={`${classes.current} ${classes.label}`}
          aria-current="page"
          title={title}
        >
          {crumb.label}
        </Text>
      );
    }
    // A level above, as a link.
    return (
      <span className={classes.level}>
        <Anchor
          component={Link}
          href={crumb.href}
          className={classes.label}
          underline="hover"
          c="dimmed"
          title={title}
        >
          {crumb.label}
        </Anchor>
        <Separator />
      </span>
    );
  }

  /** Menu with the levels that do not fit. */
  function renderHidden(hidden: Crumb[]) {
    return (
      <span className={classes.level}>
        <Menu
          position="bottom-start"
          opened={menuOpened}
          onChange={setMenuOpened}
        >
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              size={24}
              aria-label="Show levels above"
            >
              <IconDots size={16} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown className={classes.menu}>
            {hidden.map((crumb) => {
              const Icon = ENTITY_KIND_ICONS[crumb.kind];
              return (
                <Menu.Item
                  key={`${crumb.kind}:${crumb.id}`}
                  component={Link}
                  href={crumb.href}
                  leftSection={<Icon size={14} aria-hidden />}
                >
                  {crumb.label}
                </Menu.Item>
              );
            })}
          </Menu.Dropdown>
        </Menu>
        <Separator />
      </span>
    );
  }

  return (
    <nav aria-label="Breadcrumb">
      <OverflowList
        className={classes.trail}
        data={crumbs}
        getItemKey={({ kind, id }) => `${kind}:${id}`}
        collapseFrom="start"
        gap={0}
        renderItem={renderCrumb}
        renderOverflow={renderHidden}
      />
    </nav>
  );
}
