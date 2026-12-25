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
}

/**
 * The entity pages that are open next to each other, below the main
 * navigation.
 *
 * - A tab in italics is a preview: the next page that is opened takes its
 *   place. The pin keeps it, and so does the first unsaved change.
 * - A dot marks unsaved changes.
 * - Tabs that do not fit scroll sideways; the current one is always in view.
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
}: EntityTabsProps) {
  const activeRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeHref, tabs.length]);

  return (
    <nav aria-label="Open pages" className={classes.root}>
      <Scroller controlSize={36} draggable={false} h="100%">
        <ul className={classes.list}>
          {tabs.map((tab) => {
            const { href, pinned, hasDraft } = tab;
            const page = parseEntityHref(href);
            if (!page) return null;
            const node = nodes[href];
            const label = node ? navigationLabel(node) : page.id;
            const Icon = ENTITY_KIND_ICONS[page.kind];
            const isActive = href === activeHref;
            const closeProps = {
              className: classes.close,
              variant: "subtle",
              color: "gray",
              size: "sm",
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
                    size="sm"
                    aria-label={`Keep ${label} open`}
                    title="Keep open"
                    onClick={() => onPin(href)}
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
                      onClose(tab);
                    }}
                  >
                    <IconX size={14} aria-hidden />
                  </ActionIcon>
                ) : (
                  <ActionIcon {...closeProps} onClick={() => onClose(tab)}>
                    <IconX size={14} aria-hidden />
                  </ActionIcon>
                )}
              </li>
            );
          })}
        </ul>
      </Scroller>
    </nav>
  );
}
