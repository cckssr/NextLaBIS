"use client";

import { Box, Group, Text } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { IconUpload } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import { toUploadItems, type UploadItem } from "@/lib/files/uploadItems";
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
 * - The area shows as soon as files are dragged over the page.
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
    if (dropped.length === 0) return;
    setItems(toUploadItems(dropped));
    setOpened(true);
  }

  const text = isDragging
    ? `Drop here to upload${folder && ` to ${folder.slice(1)}`}`
    : "Drop files or folders here, or choose files";

  return (
    <Box pos="relative">
      {!isEmpty && children}
      {/* Above the list while files are dragged, or instead of it. */}
      {(isEmpty || isDragging) && (
        <Dropzone
          onDrop={handleDrop}
          role="button"
          aria-label="Choose files"
          p="md"
          {...(!isEmpty && {
            pos: "absolute",
            inset: 0,
            display: "grid",
            style: { zIndex: 2, alignContent: "center" },
          })}
        >
          <Group justify="center" gap="xs" wrap="nowrap">
            <IconUpload size={20} aria-hidden style={{ flexShrink: 0 }} />
            <Text size="sm" style={{ overflowWrap: "anywhere" }}>
              {text}
            </Text>
          </Group>
        </Dropzone>
      )}
      <UploadFilesDialog
        {...props}
        opened={opened}
        onClose={() => setOpened(false)}
        items={items}
        onItemsChange={setItems}
      />
    </Box>
  );
}
