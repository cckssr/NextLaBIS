"use client";

import { Button, Group, Modal, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconUpload } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  uploadEntityFiles,
  type UploadEntityFiles,
  type UploadProgress,
} from "@/lib/files/uploadFiles";
import {
  findUploadErrors,
  renameRefusedItems,
  summarizeUploadErrors,
  type UploadItem,
} from "@/lib/files/uploadItems";
import type { UploadOwner } from "@/lib/files/uploadParams";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { formatCount } from "@/lib/utils/pluralize";
import { UploadFiles } from "./UploadFiles.client";
import { UploadLeaveGuard } from "./UploadLeaveGuard.client";

export interface UploadFilesButtonProps {
  owner: UploadOwner;
  /** The files it has already; none of them is overwritten. */
  files: readonly Pick<OpenbisFile, "path">[];
  /** Without it, the server stores them. */
  onUpload?: UploadEntityFiles;
}

/** Adds files to an object or a collection, in a dialog. */
export function UploadFilesButton({
  owner,
  files,
  onUpload = uploadEntityFiles,
}: UploadFilesButtonProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController>(null);
  const existing = useMemo(
    () => files.map(({ path }) => path.replace(/^\//, "")),
    [files],
  );
  const errors = useMemo(
    () => findUploadErrors(items, "ENTITY", existing),
    [items, existing],
  );

  // Nobody would see the rest of the upload, or could stop it.
  useEffect(() => () => abort.current?.abort(), []);

  function handleClose() {
    if (progress) return;
    dialog.close();
    setItems([]);
    setError(null);
  }

  async function handleUpload() {
    const done = new Set<string>();
    abort.current = new AbortController();
    setError(null);
    setProgress({ sent: 0, total: 0, files: 0 });
    const result = await onUpload(owner, items, {
      signal: abort.current.signal,
      onProgress: setProgress,
      onFileDone: (path) => done.add(path),
    }).catch(() => ({
      ok: false as const,
      error: "The upload failed. Reload the page to see which files arrived.",
    }));
    setProgress(null);
    // Also after a failure: the list can miss files of other users.
    router.refresh();
    if (!result.ok) {
      setItems(items.filter(({ path }) => !done.has(path)));
      setError(
        done.size > 0
          ? `${formatCount(done.size, "file")} uploaded, then it stopped. ${result.error}`
          : result.error,
      );
      return;
    }
    dialog.close();
    setItems([]);
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message: `${formatCount(items.length, "file")} uploaded`,
    });
  }

  return (
    <>
      <Button
        variant="default"
        leftSection={<IconUpload size={16} aria-hidden />}
        onClick={dialog.open}
      >
        Upload files
      </Button>
      <Modal
        opened={opened}
        onClose={handleClose}
        title="Upload files"
        size="lg"
        centered
        // Neither a click beside it nor Escape may lose the chosen files.
        closeOnClickOutside={items.length === 0}
        closeOnEscape={items.length === 0}
        withCloseButton={!progress}
        closeButtonProps={{ "aria-label": "Close" }}
      >
        <Stack>
          <UploadFiles
            items={items}
            onChange={(next) => {
              setItems(next);
              setError(null);
            }}
            errors={errors}
            error={error ?? summarizeUploadErrors(errors)}
            onRenameRefused={() =>
              setItems(renameRefusedItems(items, "ENTITY", existing))
            }
            progress={progress}
          />
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={() =>
                progress ? abort.current?.abort() : handleClose()
              }
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleUpload()}
              loading={progress !== null}
              disabled={items.length === 0 || errors.size > 0}
            >
              Upload
            </Button>
          </Group>
        </Stack>
      </Modal>
      <UploadLeaveGuard active={progress !== null} />
    </>
  );
}
