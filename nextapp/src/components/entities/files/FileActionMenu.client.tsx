"use client";

import { ActionIcon, Menu } from "@mantine/core";
import {
  IconDots,
  IconDownload,
  IconFolderSymlink,
  IconPencil,
  IconTrash,
} from "@tabler/icons-react";

export interface FileActionMenuProps {
  /** Name of the file or folder. */
  name: string;
  /** Address that downloads it; folders have none. */
  downloadHref?: string;
  onRename: () => void;
  onMove: () => void;
  /** Moves it to the trash. */
  onDelete: () => void;
}

const ICON = { size: 16, "aria-hidden": true } as const;

/** What can be done with a file or folder, at the end of its row. */
export function FileActionMenu({
  name,
  downloadHref,
  onRename,
  onMove,
  onDelete,
}: FileActionMenuProps) {
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label={`Actions for ${name}`}
        >
          <IconDots size={18} aria-hidden />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {downloadHref && (
          <Menu.Item
            component="a"
            href={downloadHref}
            download
            leftSection={<IconDownload {...ICON} />}
          >
            Download
          </Menu.Item>
        )}
        <Menu.Item leftSection={<IconPencil {...ICON} />} onClick={onRename}>
          Rename
        </Menu.Item>
        <Menu.Item
          leftSection={<IconFolderSymlink {...ICON} />}
          onClick={onMove}
        >
          Move
        </Menu.Item>
        <Menu.Item
          color="danger"
          leftSection={<IconTrash {...ICON} />}
          onClick={onDelete}
        >
          Delete
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
