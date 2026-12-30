"use client";

import { AppShell } from "@mantine/core";
import { usePathname } from "next/navigation";
import { useState } from "react";

import type {
  LoadNavigationChildren,
  LoadNavigationEntities,
  LoadNavigationPath,
} from "@/lib/navigation/model";
import {
  readNavigationState,
  writeNavigationState,
} from "@/lib/navigation/navigationState";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { NavigationTree } from "./NavigationTree.client";
import { useNavigationPath } from "./useNavigationPath";
import { useNavigationEntities } from "@/components/shared/useRecentPages";

export interface SideNavProps {
  loadChildren: LoadNavigationChildren;
  loadPath: LoadNavigationPath;
  loadEntities: LoadNavigationEntities;
  /** Pages opened before this one. Keep the array stable between renders. */
  recentPages: EntityPageId[];
  /** Whether the navigation is open. @default true */
  isVisible?: boolean;
  /** Called when the page of an entity is opened. */
  onOpenPage?: () => void;
}

/**
 * Side navigation of all pages: the tree, with the current page marked.
 * The pages opened last are above it.
 * Remembers open levels and sort order in this browser. Render it only in the
 * browser, because it reads them at once.
 *
 * Client Component: follows the pathname.
 */
export function SideNav({
  loadChildren,
  loadPath,
  loadEntities,
  recentPages,
  isVisible,
  onOpenPage,
}: SideNavProps) {
  const { path, isOwner } = useNavigationPath(usePathname(), loadPath);
  const recentNodes = useNavigationEntities(recentPages, loadEntities);
  const [initialState] = useState(readNavigationState);

  return (
    <AppShell.Section grow mih={0}>
      <NavigationTree
        loadChildren={loadChildren}
        currentPath={path}
        currentIsOwner={isOwner}
        recent={{ nodes: recentNodes, count: recentPages.length }}
        defaultSort={initialState.sort}
        defaultExpanded={initialState.expanded}
        onStateChange={writeNavigationState}
        isVisible={isVisible}
        onOpenPage={onOpenPage}
      />
    </AppShell.Section>
  );
}
