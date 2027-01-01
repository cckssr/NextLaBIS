"use client";

import {
  ActionIcon,
  Anchor,
  Divider,
  Drawer,
  Group,
  ScrollArea,
  Stack,
  Text,
  UnstyledButton,
  type TreeNodeData,
} from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconChevronRight, IconCopyMinus } from "@tabler/icons-react";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import {
  DEFAULT_SORT_DIRECTION,
  navigationLabel,
  type LoadNavigationChildren,
  type NavigationNode,
  type NavigationSection,
  type NavigationSort,
} from "@/lib/navigation/model";
import type { NavigationState } from "@/lib/navigation/navigationState";
import { entityHref } from "@/lib/utils/entityHref";
import { navigationValue } from "./buildNavigationTree";
import { NavigationFilter } from "./NavigationFilter.client";
import { NavigationList } from "./NavigationList.client";
import { NavigationRecent } from "./NavigationRecent.client";
import { NavigationRows } from "./NavigationRows.client";
import { NavigationSortControl } from "./NavigationSortControl.client";
import classes from "./NavigationTree.module.css";
import { useNavigationTree } from "./useNavigationTree";

export interface NavigationTreeProps {
  /** Loads one level. Keep the function stable between renders. */
  loadChildren: LoadNavigationChildren;
  /**
   * From the space down to the current page. Its parents are opened, and it is
   * shown even if it is not among the first entries of its level. Keep the
   * array stable between renders.
   */
  currentPath?: readonly NavigationNode[];
  /**
   * The current page is a dataset of the last entity in `currentPath`: marks
   * that entity, but less than its own page.
   */
  currentIsOwner?: boolean;
  /**
   * Pages opened before, the last one first; `nodes` is `undefined` while
   * loading `count` of them.
   */
  recent?: { nodes: NavigationNode[] | undefined; count: number };
  /** @default changed, newest first */
  defaultSort?: NavigationSort;
  /** `expanded` of an earlier `onStateChange`. */
  defaultExpanded?: Record<string, boolean>;
  /** Called with the state to remember, whenever it changes. */
  onStateChange?: (state: NavigationState) => void;
  /**
   * Whether the tree is in view. The drawer closes with it.
   * @default true
   */
  isVisible?: boolean;
  /** Called when the page of an entity is opened, in the tree or the drawer. */
  onOpenPage?: () => void;
}

const SECTION_TITLES: Record<NavigationSection, string> = {
  LAB_NOTEBOOK: "Lab Notebook",
  INVENTORY: "Inventory",
};
const SECTIONS: NavigationSection[] = ["LAB_NOTEBOOK", "INVENTORY"];

const CHANGED_NEWEST_FIRST: NavigationSort = {
  by: "changed",
  direction: DEFAULT_SORT_DIRECTION.changed,
};
const NO_PATH: NavigationNode[] = [];

/**
 * Side navigation from the spaces down to the objects, with the lab notebook
 * above the inventory. Fills the height of its parent.
 *
 * - Filter and sort order stay in place while the tree scrolls. So do the
 *   titles of the sections; a click on one opens it and scrolls there.
 * - Sections can be closed with their arrow. The current page and matches of
 *   the filter open them again.
 * - The pages opened last stay above the tree, except while filtering.
 * - The filter leaves the matches of all levels, with their parents.
 * - A long level shows the first entries. "Show more" makes it longer, "Show
 *   all" opens the whole level in a drawer next to the tree.
 * - The sort order applies to every level, with collections before the objects
 *   next to them.
 * - "Close all levels" leaves only the way to the current page open.
 * - Only levels that are open are loaded.
 *
 * Client Component: open levels, filters and sort order are state.
 */
export function NavigationTree({
  loadChildren,
  currentPath = NO_PATH,
  currentIsOwner,
  recent,
  defaultSort = CHANGED_NEWEST_FIRST,
  defaultExpanded,
  onStateChange,
  isVisible = true,
  onOpenPage,
}: NavigationTreeProps) {
  const [sort, setSort] = useState(defaultSort);
  const controller = useNavigationTree({
    loadChildren,
    sort,
    rootPath: NO_PATH,
    currentPath,
    defaultExpanded,
  });
  const { expanded } = controller;
  useEffect(() => {
    onStateChange?.({ sort, expanded });
  }, [onStateChange, sort, expanded]);

  /** Kept after closing, for the transition. */
  const [list, setList] = useState<{
    path: NavigationNode[];
    filter: string;
  } | null>(null);
  const [listOpened, setListOpened] = useState(false);
  const listNode = list?.path.at(-1);

  function showAll(path: NavigationNode[], filter: string) {
    setList({ path, filter });
    setListOpened(true);
  }
  const closeList = () => setListOpened(false);
  if (listOpened && !isVisible) closeList();
  function openPageFromList() {
    closeList();
    onOpenPage?.();
  }

  const sectionElements = useRef<
    Partial<Record<NavigationSection, HTMLElement | null>>
  >({});
  const reduceMotion = useReducedMotion();
  function goToSection(section: NavigationSection) {
    // Its entries have to be there before it can scroll to them.
    flushSync(() => controller.setSectionOpen(section, true));
    sectionElements.current[section]?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  // Brings the current page into view once: when it was opened, e.g. from a
  // table, and when the filter is cleared. After that the user scrolls.
  const viewport = useRef<HTMLDivElement>(null);
  const shownPage = useRef<string>(undefined);
  const { currentKey, model, text } = controller;
  useEffect(() => {
    if (text) shownPage.current = undefined;
    if (text || shownPage.current === currentKey) return;
    const link = viewport.current?.querySelector("[aria-current]");
    if (!link) return;
    shownPage.current = currentKey;
    link.scrollIntoView({ block: "nearest" });
  }, [currentKey, model, text]);

  const { data, rows } = controller.model;
  // The tree resets itself for every new array.
  const { sections, others } = useMemo(() => {
    const sectionOf = ({ value }: TreeNodeData) => {
      const row = rows.get(value);
      return row?.type === "entity" ? row.node.section : undefined;
    };
    return {
      sections: SECTIONS.map((section) => ({
        section,
        data: data.filter((node) => sectionOf(node) === section),
      })).filter((section) => section.data.length > 0),
      // Spaces without a section, and the states loading, empty and error
      others: data.filter((node) => sectionOf(node) === undefined),
    };
  }, [data, rows]);

  const rowProps = {
    controller,
    onShowAll: showAll,
    onOpenPage,
    currentIsOwner,
  };
  return (
    <Stack gap="xs" h="100%">
      {/* Above the scrolling part, so always in view. */}
      <Group gap="xs" wrap="nowrap">
        <NavigationFilter
          aria-label="Filter navigation"
          value={controller.filter}
          onChange={controller.setFilter}
          entriesRef={viewport}
          flex={1}
        />
        {/* Closes everything that was opened on the way. */}
        <ActionIcon
          variant="default"
          size="md"
          aria-label="Close all levels"
          title="Close all levels"
          disabled={!controller.canCloseAll}
          onClick={controller.closeAll}
        >
          <IconCopyMinus size={16} />
        </ActionIcon>
      </Group>
      <NavigationSortControl value={sort} onChange={setSort} />
      {/* Pages opened last. Filter and sort order are not about them. */}
      {recent && !text && (
        <NavigationRecent
          nodes={recent.nodes}
          expectedCount={recent.count}
          opened={controller.isSectionOpen("RECENT")}
          onOpenedChange={(open) => controller.setSectionOpen("RECENT", open)}
          onOpenPage={onOpenPage}
        />
      )}
      <ScrollArea
        classNames={{ root: classes.sections, viewport: classes.viewport }}
        viewportRef={viewport}
        offsetScrollbars="present"
      >
        {/* Titles and trees are siblings: a title can only stick to the
            edges of its parent. */}
        {sections.map(({ section, data }) => {
          const title = SECTION_TITLES[section];
          const isOpen = controller.isSectionOpen(section);
          return (
            <Fragment key={section}>
              <div className={classes.sectionTitle}>
                {/* Closes and opens the section. */}
                <ActionIcon
                  className={classes.sectionToggle}
                  variant="transparent"
                  c="dimmed"
                  size={20}
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Close" : "Open"} ${title}`}
                  onClick={() => controller.setSectionOpen(section, !isOpen)}
                >
                  <IconChevronRight
                    size={14}
                    className={classes.chevron}
                    data-open={isOpen || undefined}
                  />
                </ActionIcon>
                {/* Title, scrolls to the section. */}
                <UnstyledButton
                  className={classes.sectionLink}
                  aria-label={`Go to ${title}`}
                  onClick={() => goToSection(section)}
                >
                  <Divider label={title} labelPosition="left" />
                </UnstyledButton>
              </div>
              {/* Spaces of the section. */}
              <div
                className={classes.section}
                ref={(element) => {
                  sectionElements.current[section] = element;
                }}
              >
                {isOpen && (
                  <NavigationRows
                    {...rowProps}
                    data={data}
                    aria-label={title}
                  />
                )}
              </div>
            </Fragment>
          );
        })}
        {/* Spaces without a section, or the state of the whole tree. */}
        {others.length > 0 && (
          <NavigationRows {...rowProps} data={others} aria-label="Spaces" />
        )}
      </ScrollArea>
      {/* One whole level, next to the tree. */}
      <Drawer
        opened={listOpened}
        onClose={closeList}
        size="sm"
        // Next to the tree and below the header, which stay usable.
        classNames={{
          inner: classes.besideTree,
          overlay: classes.besideTree,
          content: classes.list,
          body: classes.listBody,
        }}
        overlayProps={{ backgroundOpacity: 0.2 }}
        lockScroll={false}
        transitionProps={{ transition: "fade" }}
        closeButtonProps={{ "aria-label": "Close list" }}
        title={
          list &&
          listNode && (
            <>
              <Text size="xs" c="dimmed" className={classes.title}>
                {list.path.slice(0, -1).map(navigationLabel).join(" / ")}
              </Text>
              <Anchor
                component={Link}
                href={entityHref(listNode.kind, listNode.permId)}
                onClick={openPageFromList}
                c="inherit"
                fw={600}
                className={classes.title}
              >
                {navigationLabel(listNode)}
              </Anchor>
            </>
          )
        }
      >
        {list && (
          <NavigationList
            key={`${navigationValue(list.path)} ${list.filter}`}
            loadChildren={loadChildren}
            path={list.path}
            currentPath={currentPath}
            sort={sort}
            onSortChange={setSort}
            defaultFilter={list.filter}
            onShowAll={showAll}
            onOpenPage={openPageFromList}
            currentIsOwner={currentIsOwner}
          />
        )}
      </Drawer>
    </Stack>
  );
}
