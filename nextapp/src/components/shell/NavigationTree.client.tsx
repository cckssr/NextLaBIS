"use client";

import {
  Anchor,
  Divider,
  Drawer,
  Stack,
  Text,
  type TreeNodeData,
} from "@mantine/core";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  navigationLabel,
  type LoadNavigationChildren,
  type NavigationNode,
  type NavigationSection,
  type NavigationSort,
} from "../../lib/navigation/model";
import { entityHref } from "../../lib/utils/entityHref";
import { navigationValue } from "./buildNavigationTree";
import { NavigationList } from "./NavigationList.client";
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
  /** @default "changed" */
  defaultSort?: NavigationSort;
}

const SECTION_TITLES: Record<NavigationSection, string> = {
  LAB_NOTEBOOK: "Lab Notebook",
  INVENTORY: "Inventory",
};
const SECTIONS: NavigationSection[] = ["LAB_NOTEBOOK", "INVENTORY"];

const NO_PATH: NavigationNode[] = [];

/**
 * Side navigation from the spaces down to the objects, with the lab notebook
 * above the inventory.
 *
 * - A long level shows the first entries and a filter. "Show more" makes it
 *   longer, "Show all" opens the whole level in a drawer next to the tree.
 * - The sort order applies to objects. Spaces, projects and collections stay
 *   sorted by name, so they keep their place.
 * - Only levels that are open are loaded.
 *
 * Client Component: open levels, filters and sort order are state.
 */
export function NavigationTree({
  loadChildren,
  currentPath = NO_PATH,
  defaultSort = "changed",
}: NavigationTreeProps) {
  const [sort, setSort] = useState(defaultSort);
  const controller = useNavigationTree({
    loadChildren,
    sort,
    rootPath: NO_PATH,
    currentPath,
  });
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

  const { data, rows } = controller.model;
  // The tree resets itself for every new array.
  const { sections, others } = useMemo(() => {
    const sectionOf = ({ value }: TreeNodeData) => {
      const row = rows.get(value);
      return row?.type === "entity" ? row.node.section : undefined;
    };
    return {
      sections: SECTIONS.map((section) => ({
        title: SECTION_TITLES[section],
        data: data.filter((node) => sectionOf(node) === section),
      })).filter((section) => section.data.length > 0),
      // Spaces without a section, and the states loading, empty and error
      others: data.filter((node) => sectionOf(node) === undefined),
    };
  }, [data, rows]);

  return (
    <Stack gap="xs">
      <NavigationSortControl value={sort} onChange={setSort} />
      {sections.map((section) => (
        <div key={section.title}>
          <Divider label={section.title} labelPosition="left" mb={4} />
          <NavigationRows
            controller={controller}
            data={section.data}
            aria-label={section.title}
            onShowAll={showAll}
          />
        </div>
      ))}
      {others.length > 0 && (
        <NavigationRows
          controller={controller}
          data={others}
          aria-label="Spaces"
          onShowAll={showAll}
        />
      )}
      <Drawer
        opened={listOpened}
        onClose={closeList}
        size="sm"
        // Next to the tree and below the header, which stay usable.
        classNames={{ inner: classes.besideTree, overlay: classes.besideTree }}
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
                onClick={closeList}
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
            onOpenPage={closeList}
          />
        )}
      </Drawer>
    </Stack>
  );
}
