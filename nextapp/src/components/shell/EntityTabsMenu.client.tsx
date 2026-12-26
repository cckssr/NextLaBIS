"use client";

import {
  ActionIcon,
  Box,
  Group,
  Kbd,
  Menu,
  Text,
  VisuallyHidden,
} from "@mantine/core";
import { useOs } from "@mantine/hooks";
import { IconChevronDown, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { Fragment } from "react";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import { NO_TAB_HREF, type EntityTab } from "@/lib/navigation/entityTabs";
import { navigationLabel } from "@/lib/navigation/model";
import { parseEntityHref } from "@/lib/utils/entityHref";
import classes from "./EntityTabs.module.css";
import type { EntityTabNodes } from "./useEntityTabs";

export interface EntityTabsMenuProps {
  tabs: EntityTab[];
  /** Entities by path, as in `EntityTabs`. */
  nodes: EntityTabNodes;
  /** Path of the current page; `null` if it is no entity page. */
  activeHref: string | null;
  /** Called before an entry opens its page. */
  onSelect: (href: string) => void;
  onCloseAll: () => void;
}

/**
 * Lists the open pages below each other, for when they do not fit in the row,
 * closes all of them, and names the shortcuts. Part of
 * [Shell/EntityTabs](?path=/docs/shell-entitytabs--docs).
 *
 * Client Component: opens and closes.
 */
export function EntityTabsMenu({
  tabs,
  nodes,
  activeHref,
  onSelect,
  onCloseAll,
}: EntityTabsMenuProps) {
  const os = useOs();
  const isApple = os === "macos" || os === "ios";
  const modifiers = isApple ? ["⌃", "⌥"] : ["Ctrl", "Alt"];
  const shift = isApple ? "⇧" : "Shift";
  const shortcuts = [
    { label: "Switch tab", modifiers },
    { label: "Move tab", modifiers: [...modifiers, shift] },
  ];
  const closeAllProps = {
    leftSection: <IconX size={14} aria-hidden />,
    children: "Close all",
  };
  return (
    <Menu
      position="bottom-end"
      width={300}
      // An element in a menu that is no entry confuses screen readers.
      withInitialFocusPlaceholder={false}
    >
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          size={35}
          radius={0}
          className={classes.menu}
          aria-label="All open pages"
          title="All open pages"
        >
          <IconChevronDown size={16} aria-hidden />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {/* The pages, in the order of their tabs. */}
        <Box mah="60vh" style={{ overflowY: "auto" }}>
          {tabs.map(({ href, hasDraft }) => {
            const page = parseEntityHref(href);
            if (!page) return null;
            const node = nodes[href];
            const label = node ? navigationLabel(node) : page.id;
            const Icon = ENTITY_KIND_ICONS[page.kind];
            const isActive = href === activeHref;
            return (
              <Menu.Item
                key={href}
                component={Link}
                href={href}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                title={label}
                leftSection={<Icon size={14} aria-hidden />}
                rightSection={
                  hasDraft && (
                    <>
                      <span className={classes.draft} aria-hidden />
                      <VisuallyHidden>unsaved changes</VisuallyHidden>
                    </>
                  )
                }
                onNavigate={() => onSelect(href)}
              >
                <Text size="sm" fw={isActive ? 600 : undefined} truncate>
                  {label}
                </Text>
              </Menu.Item>
            );
          })}
        </Box>
        <Menu.Divider />
        {/* Close all. On an entity page a link, as for closing one tab. */}
        {activeHref === null ? (
          <Menu.Item {...closeAllProps} onClick={onCloseAll} />
        ) : (
          <Menu.Item
            {...closeAllProps}
            component={Link}
            href={NO_TAB_HREF}
            onNavigate={onCloseAll}
          />
        )}
        <Menu.Divider className={classes.shortcutsDivider} />
        {/* Shortcuts, which nobody would find otherwise. The arrows are named in
            hidden text, because a menu must not contain an `aria-label` here. */}
        <Menu.Label className={classes.shortcuts}>
          {shortcuts.map(({ label, modifiers }) => (
            <Fragment key={label}>
              <span>{label}</span>
              <Group gap={2} justify="flex-end" wrap="nowrap">
                {modifiers.map((key) => (
                  <Fragment key={key}>
                    <Kbd size="sm">{key}</Kbd>
                    <span>+</span>
                  </Fragment>
                ))}
                <Kbd size="sm">
                  <span aria-hidden>←</span>
                  <VisuallyHidden>Left arrow</VisuallyHidden>
                </Kbd>
                <span>/</span>
                <Kbd size="sm">
                  <span aria-hidden>→</span>
                  <VisuallyHidden>Right arrow</VisuallyHidden>
                </Kbd>
              </Group>
            </Fragment>
          ))}
        </Menu.Label>
      </Menu.Dropdown>
    </Menu>
  );
}
