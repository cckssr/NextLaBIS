"use client";

import { Modal } from "@mantine/core";

import { FileDetails, type FileDetailsProps } from "./FileDetails.client";

export interface FilePreviewDialogProps extends FileDetailsProps {
  opened: boolean;
  onClose: () => void;
}

/** Shows a file in a dialog, with its image if it has one. */
export function FilePreviewDialog({
  opened,
  onClose,
  ...details
}: FilePreviewDialogProps) {
  return (
    // For the enlarged image, which is a dialog on top of this one.
    <Modal.Stack>
      <Modal
        stackId="details"
        opened={opened}
        onClose={onClose}
        title={details.file.name}
        size="xl"
        centered
        styles={{ title: { overflowWrap: "anywhere" } }}
        closeButtonProps={{ "aria-label": "Close" }}
      >
        <FileDetails {...details} />
      </Modal>
    </Modal.Stack>
  );
}
