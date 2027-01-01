"use client";

import { Button, Group, Modal, Stack } from "@mantine/core";
import { useDisclosure, useWindowEvent } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconUpload } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import {
  uploadEntityFiles,
  type UploadEntityFiles,
  type UploadProgress,
} from "@/lib/files/uploadFiles";
import {
  findUploadErrors,
  summarizeUploadErrors,
  type UploadItem,
} from "@/lib/files/uploadItems";
import {
  closestFolder,
  findFolders,
  isWithin,
  TOP_FOLDER,
} from "@/lib/files/fileTree";
import type { UploadOwner } from "@/lib/files/uploadParams";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { formatCount } from "@/lib/utils/pluralize";
import { useOpenFolder } from "@/components/entities/files/useOpenFolder";
import { UploadFiles } from "./UploadFiles.client";

export interface UploadFilesButtonProps {
  owner: UploadOwner;
  /** The files it has already; none of them is overwritten. */
  files: readonly Pick<OpenbisFile, "path">[];
  /** Paths of its folders. */
  folders?: readonly string[];
  /** Without it, the server stores them. */
  onUpload?: UploadEntityFiles;
}

/**
 * Adds files to an object or a collection, in a dialog. They go into the folder
 * that is open in the list of files.
 */
export function UploadFilesButton({
  owner,
  files,
  folders,
  onUpload = uploadEntityFiles,
}: UploadFilesButtonProps) {
  const router = useRouter();
  const [opened, dialog] = useDisclosure(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController>(null);
  const [chosen] = useOpenFolder(owner.permId);
  const allFolders = useMemo(
    () => findFolders(files, folders),
    [files, folders],
  );
  const folder = closestFolder(chosen ?? TOP_FOLDER, allFolders);
  const errors = useMemo(() => {
    const inFolder = (paths: readonly string[]) =>
      paths
        .filter((path) => isWithin(path, folder))
        .map((path) => path.slice(folder.length + 1));
    return findUploadErrors(
      items,
      "ENTITY",
      inFolder(files.map(({ path }) => path)),
      inFolder(allFolders),
    );
  }, [items, files, folder, allFolders]);

  // Another page would stop the upload.
  useWindowEvent("beforeunload", (event) => {
    if (progress) event.preventDefault();
  });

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
    if (done.size > 0 || result.ok) router.refresh();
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
        title={folder ? `Upload files to ${folder.slice(1)}` : "Upload files"}
        styles={{ title: { overflowWrap: "anywhere" } }}
        size="lg"
        centered
        // A click beside it must not lose the chosen files.
        closeOnClickOutside={items.length === 0}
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
    </>
  );
}
