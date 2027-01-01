"use client";

import { Button, Group, Modal, Stack } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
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
import { isWithin } from "@/lib/files/fileTree";
import type { UploadOwner } from "@/lib/files/uploadParams";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { formatCount } from "@/lib/utils/pluralize";
import { useTargetFolder } from "@/components/entities/files/useOpenFolder";
import { UploadFiles } from "./UploadFiles.client";
import { UploadLeaveGuard } from "./UploadLeaveGuard.client";

export interface UploadFilesDialogProps {
  opened: boolean;
  onClose: () => void;
  /** The chosen files; none after it has closed. */
  items: readonly UploadItem[];
  onItemsChange: (items: UploadItem[]) => void;
  owner: UploadOwner;
  /** The files it has already; none of them is overwritten. */
  files: readonly Pick<OpenbisFile, "path">[];
  /** Paths of its folders. */
  folders?: readonly string[];
  /** Without it, the server stores them. */
  onUpload?: UploadEntityFiles;
}

/**
 * Chooses, checks, and uploads files for an object or a collection. They go into
 * the folder that is open in the list of files.
 */
export function UploadFilesDialog({
  opened,
  onClose,
  items,
  onItemsChange,
  owner,
  files,
  folders,
  onUpload = uploadEntityFiles,
}: UploadFilesDialogProps) {
  const router = useRouter();
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController>(null);
  const { folder, folders: allFolders } = useTargetFolder(
    owner.permId,
    files,
    folders,
  );
  const existing = useMemo(() => {
    const inFolder = (paths: readonly string[]) =>
      paths
        .filter((path) => isWithin(path, folder))
        .map((path) => path.slice(folder.length + 1));
    return {
      files: inFolder(files.map(({ path }) => path)),
      folders: inFolder(allFolders),
    };
  }, [files, folder, allFolders]);
  const errors = useMemo(
    () => findUploadErrors(items, "ENTITY", existing.files, existing.folders),
    [items, existing],
  );

  // Nobody would see the rest of the upload, or could stop it.
  useEffect(() => () => abort.current?.abort(), []);

  function handleClose() {
    if (progress) return;
    onClose();
    onItemsChange([]);
    setError(null);
  }

  async function handleUpload() {
    const done = new Set<string>();
    abort.current = new AbortController();
    setError(null);
    setProgress({ sent: 0, total: 0, files: 0 });
    const prefix = `${folder}/`.slice(1);
    const placed = items.map((item) => ({
      ...item,
      path: prefix + item.path,
    }));
    const result = await onUpload(owner, placed, {
      signal: abort.current.signal,
      onProgress: setProgress,
      onFileDone: (path) => done.add(path.slice(prefix.length)),
    }).catch(() => ({
      ok: false as const,
      error: "The upload failed. Reload the page to see which files arrived.",
    }));
    setProgress(null);
    // Also after a failure: the list can miss files of other users.
    router.refresh();
    if (!result.ok) {
      onItemsChange(items.filter(({ path }) => !done.has(path)));
      setError(
        done.size > 0
          ? `${formatCount(done.size, "file")} uploaded, then it stopped. ${result.error}`
          : result.error,
      );
      return;
    }
    onClose();
    onItemsChange([]);
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message: `${formatCount(items.length, "file")} uploaded`,
    });
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={folder ? `Upload files to ${folder.slice(1)}` : "Upload files"}
      styles={{ title: { overflowWrap: "anywhere" } }}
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
            onItemsChange(next);
            setError(null);
          }}
          errors={errors}
          error={error ?? summarizeUploadErrors(errors)}
          onRenameRefused={() =>
            onItemsChange(
              renameRefusedItems(
                items,
                "ENTITY",
                existing.files,
                existing.folders,
              ),
            )
          }
          progress={progress}
        />
        <Group justify="flex-end">
          <Button
            variant="default"
            onClick={() => (progress ? abort.current?.abort() : handleClose())}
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
      <UploadLeaveGuard active={progress !== null} />
    </Modal>
  );
}
