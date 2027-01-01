"use client";

import { Box, NavLink } from "@mantine/core";
import { IconFolder, IconFolderOpen } from "@tabler/icons-react";
import { useState } from "react";

import {
  isWithin,
  nameOf,
  parentFolder,
  pathOfFolders,
  TOP_FOLDER,
} from "@/lib/files/fileTree";
import { dropFolderProps } from "./useFileRowDrag";

export interface FolderTreeProps {
  /** Paths of all folders, without the top level (`findFolders`). */
  folders: readonly string[];
  /** The open folder. */
  folder: string;
  hrefOf: (folder: string) => string;
  onOpen: (folder: string) => void;
}

/**
 * All folders of an entity. A click opens a folder and shows those in it; a
 * click on the open one hides them. Rows of the list can be dragged on a folder.
 */
export function FolderTree({
  folders,
  folder,
  hrefOf,
  onOpen,
}: FolderTreeProps) {
  /** What the user has opened and closed; the way to the open folder shows. */
  const [chosen, setChosen] = useState<ReadonlyMap<string, boolean>>(new Map());
  const isExpanded = (path: string) =>
    isWithin(folder, path) || (chosen.get(path) ?? path === folder);

  function renderFolder(path: string) {
    const inside = path
      ? folders.filter((other) => parentFolder(other) === path)
      : [];
    const isOpen = path === folder;
    const Icon = isOpen ? IconFolderOpen : IconFolder;
    return (
      <NavLink
        key={path}
        {...dropFolderProps(path)}
        href={hrefOf(path)}
        label={path ? nameOf(path) : "All files"}
        active={isOpen}
        color="gray"
        aria-current={isOpen || undefined}
        leftSection={<Icon size={16} stroke={1.5} aria-hidden />}
        childrenOffset="md"
        styles={{ label: { overflowWrap: "anywhere" } }}
        opened={isExpanded(path)}
        onChange={(next) =>
          setChosen(new Map(chosen).set(path, isOpen ? next : true))
        }
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          if (!isOpen) onOpen(path);
        }}
      >
        {inside.length > 0 ? inside.map(renderFolder) : undefined}
      </NavLink>
    );
  }

  return (
    <Box component="nav" aria-label="Folders">
      {renderFolder(TOP_FOLDER)}
      {folders
        .filter((path) => pathOfFolders(path).length === 1)
        .map(renderFolder)}
    </Box>
  );
}
