"use client";

import {
  ActionIcon,
  Button,
  FileButton,
  Group,
  Progress,
  ScrollArea,
  Stack,
  Text,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { IconFolder, IconPencil, IconUpload, IconX } from "@tabler/icons-react";
import { useState, type Ref } from "react";

import { readChosenFiles } from "@/lib/files/readChosenFiles";
import type { UploadProgress } from "@/lib/files/uploadFiles";
import {
  addUploadItems,
  NO_FILES_DROPPED,
  renameUploadItem,
  totalSize,
  toUploadItems,
  type UploadItem,
} from "@/lib/files/uploadItems";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { formatFileSize } from "@/lib/utils/formatFileSize";
import { formatCount } from "@/lib/utils/pluralize";
import { UploadPathInput } from "./UploadPathInput.client";

/** Files listed at once; a folder can have thousands. */
const LISTED_FILES = 50;

export interface UploadFilesProps {
  items: readonly UploadItem[];
  onChange: (items: UploadItem[]) => void;
  /** Why a file cannot be uploaded, by path (`findUploadErrors`). */
  errors?: ReadonlyMap<string, string>;
  /** What is wrong with the files as a whole. */
  error?: string | null;
  /** Gives all files with an error a path without one (`renameRefusedItems`). */
  onRenameRefused?: () => void;
  /** While the files are sent; they cannot be changed then. */
  progress?: UploadProgress | null;
  /** Stops sending; without it, there is no button for that. */
  onCancel?: () => void;
  /** The area for new files, e.g. to move the focus there. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Chooses files to upload, and shows how far the upload is.
 *
 * - Files and folders can be dropped; files can be chosen with a click, and
 *   folders with a button.
 * - A file with the path of an earlier one replaces it.
 * - Files that openBIS would refuse come first in the list, with the reason.
 *   They can be renamed one by one, or all at once.
 */
export function UploadFiles({
  items,
  onChange,
  errors = new Map(),
  error,
  onRenameRefused,
  progress,
  onCancel,
  ref,
}: UploadFilesProps) {
  const locale = useDisplayLocale();
  /** The file whose path is a text field. */
  const [renamed, setRenamed] = useState<string | null>(null);
  /** The last folder had no files. */
  const [nothingAdded, setNothingAdded] = useState(false);

  function add(files: File[]) {
    const added = toUploadItems(files);
    setNothingAdded(added.length === 0);
    if (added.length > 0) onChange(addUploadItems(items, added));
  }
  const sorted = items.toSorted(
    (a, b) => Number(errors.has(b.path)) - Number(errors.has(a.path)),
  );
  const listed = sorted.slice(0, LISTED_FILES);
  const size = (bytes: number) => formatFileSize(bytes, locale);

  function rename(path: string, next: string) {
    setRenamed(null);
    if (next === path) return;
    onChange(
      items.map((item) =>
        item.path === path ? renameUploadItem(item, next) : item,
      ),
    );
  }

  return (
    <Stack gap="sm">
      {/* Where files are dropped or chosen; while sending, how far it is. */}
      {progress ? (
        <Group wrap="nowrap" align="flex-end">
          <Stack gap={4} flex={1} miw={0}>
            <Text size="sm" role="status">
              {progress.files === items.length
                ? "All files have arrived, openBIS is storing them"
                : `${progress.files} of ${formatCount(items.length, "file")} uploaded`}
            </Text>
            <Progress
              value={
                progress.total > 0
                  ? (progress.sent / progress.total) * 100
                  : 100
              }
              animated
              aria-label="Uploaded"
            />
            <Text size="xs" c="dimmed">
              {size(progress.sent)} of {size(progress.total)}
            </Text>
          </Stack>
          {onCancel && progress.files < items.length && (
            <Button variant="default" onClick={onCancel} flex="none">
              Cancel upload
            </Button>
          )}
        </Group>
      ) : (
        <Group align="stretch" gap="sm">
          <Dropzone
            ref={ref}
            onDropAny={add}
            // Says nothing about an empty folder.
            onDrop={() => {}}
            getFilesFromEvent={readChosenFiles}
            role="button"
            aria-label="Choose files"
            flex="1 1 16rem"
            p="md"
          >
            <Group justify="center" gap="xs" wrap="nowrap">
              <IconUpload size={20} aria-hidden style={{ flexShrink: 0 }} />
              <Text size="sm">Drop files or folders here, or choose files</Text>
            </Group>
          </Dropzone>
          <FileButton
            multiple
            onChange={add}
            inputProps={{ ...{ webkitdirectory: "" }, "aria-label": "Folder" }}
          >
            {(props) => (
              <Button
                {...props}
                variant="default"
                h="auto"
                mih={36}
                leftSection={<IconFolder size={16} aria-hidden />}
              >
                Choose folder
              </Button>
            )}
          </FileButton>
        </Group>
      )}
      {nothingAdded && !progress && (
        <Text size="sm" c="warning" role="status">
          {NO_FILES_DROPPED}
        </Text>
      )}
      {/* What is wrong with the files as a whole. */}
      {error && (
        <Text size="sm" c="danger" role="alert">
          {error}
        </Text>
      )}
      {/* What can be done with all refused files at once. */}
      {errors.size > 0 && !progress && (
        <Group gap="xs">
          {onRenameRefused && (
            <Button size="xs" variant="default" onClick={onRenameRefused}>
              Rename automatically
            </Button>
          )}
          <Button
            size="xs"
            variant="default"
            onClick={() =>
              onChange(items.filter(({ path }) => !errors.has(path)))
            }
          >
            Remove {formatCount(errors.size, "file")}
          </Button>
        </Group>
      )}
      {/* The chosen files. */}
      {items.length > 0 && (
        <Stack gap={4}>
          {!progress && (
            <Text size="sm" c="dimmed">
              {formatCount(items.length, "file")}, {size(totalSize(items))}
            </Text>
          )}
          <ScrollArea.Autosize mah={280} type="auto">
            <Stack component="ul" gap={2} m={0} p={0} aria-label="Chosen files">
              {listed.map(({ path, file, originalPath }) => (
                <Group
                  key={path}
                  component="li"
                  wrap="nowrap"
                  gap="xs"
                  style={{ listStyle: "none" }}
                >
                  <Stack gap={0} flex={1} miw={0}>
                    {path === renamed && !progress ? (
                      <UploadPathInput
                        path={path}
                        taken={items.map((item) => item.path)}
                        onDone={(next) => rename(path, next)}
                      />
                    ) : (
                      <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                        {path}
                      </Text>
                    )}
                    {originalPath && originalPath !== path && (
                      <Text
                        size="xs"
                        c="dimmed"
                        style={{ overflowWrap: "anywhere" }}
                      >
                        was {originalPath}
                      </Text>
                    )}
                    {errors.has(path) && (
                      <Text size="xs" c="danger">
                        {errors.get(path)}
                      </Text>
                    )}
                  </Stack>
                  <Text size="sm" c="dimmed" flex="none">
                    {size(file.size)}
                  </Text>
                  {!progress && errors.has(path) && (
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      flex="none"
                      aria-label={`Rename ${path}`}
                      onClick={() => setRenamed(path)}
                    >
                      <IconPencil size={16} aria-hidden />
                    </ActionIcon>
                  )}
                  {!progress && (
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      flex="none"
                      aria-label={`Remove ${path}`}
                      onClick={() =>
                        onChange(items.filter((item) => item.path !== path))
                      }
                    >
                      <IconX size={16} aria-hidden />
                    </ActionIcon>
                  )}
                </Group>
              ))}
            </Stack>
          </ScrollArea.Autosize>
          {items.length > listed.length && (
            <Text size="sm" c="dimmed">
              And {items.length - listed.length} more
            </Text>
          )}
        </Stack>
      )}
    </Stack>
  );
}
