"use client";

import {
  ActionIcon,
  Scroller,
  Skeleton,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import { IconPin, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import { hrefAfterClosing, type EntityTab } from "@/lib/navigation/entityTabs";
import { navigationLabel } from "@/lib/navigation/model";
import { parseEntityHref } from "@/lib/utils/entityHref";
import classes from "./EntityTabs.module.css";
import { EntityTabsMenu } from "./EntityTabsMenu.client";
import type { EntityTabNodes } from "./useEntityTabs";

export interface EntityTabsProps {
  tabs: EntityTab[];
  /** Entities by path. A tab without entry is loading, `null` is unknown. */
  nodes: EntityTabNodes;
  /** Path of the current page; `null` if it is no entity page. */
  activeHref: string | null;
  /** Called before a tab opens its page. */
  onSelect: (href: string) => void;
  onPin: (href: string) => void;
  onClose: (tab: EntityTab) => void;
  onCloseAll: () => void;
}

/**
 * The entity pages that are open next to each other, below the main
 * navigation.
 *
 * - A tab in italics is a preview: the next page that is opened takes its
 *   place. The pin keeps it, and so does the first unsaved change.
 * - A dot marks unsaved changes.
 * - After closing a tab the focus moves to the one that is shown next.
 * - Tabs that do not fit scroll sideways; the current one is always in view.
 *   With two or more, a menu at the end lists and closes all of them.
 *
 * Links in a list, not Mantine `Tabs`: each tab is a page with its own URL,
 * and a tab of an ARIA tab list may not contain buttons.
 *
 * Client Component: the browser knows which pages are open.
 */
export function EntityTabs({
  tabs,
  nodes,
  activeHref,
  onSelect,
  onPin,
  onClose,
  onCloseAll,
}: EntityTabsProps) {
  const activeRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // Names that arrive later make the tabs wider.
  }, [activeHref, tabs.length, nodes]);

  // The button that has the focus disappears; keep the focus in the row.
  const listRef = useRef<HTMLUListElement>(null);
  function focusTab(href: string) {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(href)}"]`)
      ?.focus({ preventScroll: true });
  }
  function handlePin(href: string) {
    focusTab(href);
    onPin(href);
  }
  function handleClose(tab: EntityTab) {
    focusTab(hrefAfterClosing(tabs, tab.href));
    onClose(tab);
  }

  return (
    <nav aria-label="Open pages" className={classes.root}>
      <Scroller controlSize={36} draggable={false} h="100%" flex={1} miw={0}>
        <ul className={classes.list} ref={listRef}>
          {tabs.map((tab) => {
            const { href, pinned, hasDraft } = tab;
            const page = parseEntityHref(href);
            if (!page) return null;
            const node = nodes[href];
            const label = node ? navigationLabel(node) : page.id;
            const Icon = ENTITY_KIND_ICONS[page.kind];
            const isActive = href === activeHref;
            const closeProps = {
              className: `${classes.action} ${classes.close}`,
              variant: "subtle",
              color: "gray",
              size: 24,
              "aria-label": `Close ${label}`,
              title: "Close",
            };
            return (
              <li
                key={href}
                ref={isActive ? activeRef : undefined}
                className={classes.tab}
                data-active={isActive || undefined}
                data-pinned={pinned || undefined}
              >
                {/* Link to the page: kind, name, and unsaved changes. */}
                <UnstyledButton
                  component={Link}
                  href={href}
                  data-tab={href}
                  // The page opens where the user left it.
                  scroll={false}
                  className={classes.link}
                  aria-current={isActive ? "page" : undefined}
                  title={
                    node && label !== node.code
                      ? `${label} (${node.code})`
                      : label
                  }
                  onNavigate={() => onSelect(href)}
                  onDoubleClick={() => onPin(href)}
                >
                  <Icon size={14} className={classes.icon} aria-hidden />
                  {node === undefined ? (
                    <Skeleton height={10} width={80} />
                  ) : (
                    <span className={classes.label}>{label}</span>
                  )}
                  {hasDraft && (
                    <>
                      <span className={classes.draft} aria-hidden />
                      <VisuallyHidden>unsaved changes</VisuallyHidden>
                    </>
                  )}
                </UnstyledButton>
                {/* Keeps a preview open. */}
                {!pinned && (
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size={24}
                    className={classes.action}
                    aria-label={`Keep ${label} open`}
                    title="Keep open. Otherwise, the next page replaces this tab."
                    onClick={() => handlePin(href)}
                  >
                    <IconPin size={14} aria-hidden />
                  </ActionIcon>
                )}
                {/* Close. For the current page a link to the one shown next, so
                    that unsaved changes without a backup can stop it. */}
                {isActive ? (
                  <ActionIcon
                    {...closeProps}
                    component={Link}
                    href={hrefAfterClosing(tabs, href)}
                    scroll={false}
                    onNavigate={() => {
                      onSelect(hrefAfterClosing(tabs, href));
                      handleClose(tab);
                    }}
                  >
                    <IconX size={14} aria-hidden />
                  </ActionIcon>
                ) : (
                  <ActionIcon {...closeProps} onClick={() => handleClose(tab)}>
                    <IconX size={14} aria-hidden />
                  </ActionIcon>
                )}
              </li>
            );
          })}
        </ul>
      </Scroller>
      {/* All of them in a list, and "Close all". */}
      {tabs.length > 1 && (
        <EntityTabsMenu
          tabs={tabs}
          nodes={nodes}
          activeHref={activeHref}
          onSelect={onSelect}
          onCloseAll={onCloseAll}
        />
      )}
    </nav>
  );
}
