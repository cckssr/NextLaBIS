"use client";

import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconUpload } from "@tabler/icons-react";
import { useState } from "react";

import type { UploadItem } from "@/lib/files/uploadItems";
import {
  UploadFilesDialog,
  type UploadFilesDialogProps,
} from "./UploadFilesDialog.client";

export type UploadFilesButtonProps = Pick<
  UploadFilesDialogProps,
  "owner" | "files" | "folders" | "onUpload"
>;

/** Adds files to an object or a collection, in a dialog. */
export function UploadFilesButton(props: UploadFilesButtonProps) {
  const [opened, dialog] = useDisclosure(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  return (
    <>
      <Button
        variant="default"
        leftSection={<IconUpload size={16} aria-hidden />}
        onClick={dialog.open}
      >
        Upload files
      </Button>
      <UploadFilesDialog
        {...props}
        opened={opened}
        onClose={dialog.close}
        items={items}
        onItemsChange={setItems}
      />
    </>
  );
}
