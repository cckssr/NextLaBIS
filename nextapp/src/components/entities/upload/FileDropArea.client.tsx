"use client";

import { Box, getDefaultZIndex, Group, Portal, Text } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { notifications } from "@mantine/notifications";
import { IconUpload } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import { readChosenFiles } from "@/lib/files/readChosenFiles";
import {
  NO_FILES_DROPPED,
  toUploadItems,
  type UploadItem,
} from "@/lib/files/uploadItems";
import { useTargetFolder } from "@/components/entities/files/useOpenFolder";
import {
  UploadFilesDialog,
  type UploadFilesDialogProps,
} from "./UploadFilesDialog.client";
import { useFileDrag } from "./useFileDrag";

export interface FileDropAreaProps extends Pick<
  UploadFilesDialogProps,
  "owner" | "files" | "folders" | "onUpload"
> {
  /** The list of files. */
  children: ReactNode;
}

/**
 * Takes files that are dropped on the list of files, and opens the upload
 * dialog with them.
 *
 * - While files are dragged over the page, the area covers all of it, so that
 *   it can be seen and hit wherever the list is.
 * - Without any files or folders, it is there instead of the list.
 */
export function FileDropArea({ children, ...props }: FileDropAreaProps) {
  const { owner, files } = props;
  const [items, setItems] = useState<UploadItem[]>([]);
  const [opened, setOpened] = useState(false);
  const isDragging = useFileDrag();
  const { folder, folders } = useTargetFolder(
    owner.permId,
    files,
    props.folders,
  );
  const isEmpty = files.length === 0 && folders.length === 0;

  function handleDrop(dropped: File[]) {
    const chosen = toUploadItems(dropped);
    if (chosen.length === 0) {
      notifications.show({ color: "warning", message: NO_FILES_DROPPED });
      return;
    }
    setItems(chosen);
    setOpened(true);
  }

  const dropzone = {
    onDropAny: handleDrop,
    getFilesFromEvent: readChosenFiles,
    // `onDrop` says nothing about an empty folder.
    onDrop: () => {},
    role: "button",
    "aria-label": "Choose files",
    p: "md",
  } as const;
  const renderText = (text: string) => (
    <Group justify="center" gap="xs" wrap="nowrap">
      <IconUpload size={20} aria-hidden style={{ flexShrink: 0 }} />
      <Text size="sm" style={{ overflowWrap: "anywhere" }}>
        {text}
      </Text>
    </Group>
  );

  return (
    <>
      {/* The list, or without files an area in its place. */}
      {isEmpty ? (
        <Dropzone {...dropzone}>
          {renderText("Drop files or folders here, or choose files")}
        </Dropzone>
      ) : (
        children
      )}
      {/* Over the whole page while files are dragged, but below a dialog. It
          stays mounted, because a folder is read only after the drop. */}
      <Portal>
        <Box
          display={isDragging && !opened ? "block" : "none"}
          pos="fixed"
          inset={0}
          p="md"
          bg="var(--mantine-color-body)"
          style={{ zIndex: getDefaultZIndex("modal") - 1 }}
        >
          <Dropzone
            {...dropzone}
            h="100%"
            display="grid"
            style={{ alignContent: "center" }}
          >
            {renderText(
              `Drop here to upload${folder && ` to ${folder.slice(1)}`}`,
            )}
          </Dropzone>
        </Box>
      </Portal>
      <UploadFilesDialog
        {...props}
        opened={opened}
        onClose={() => setOpened(false)}
        items={items}
        onItemsChange={setItems}
      />
    </>
  );
}
