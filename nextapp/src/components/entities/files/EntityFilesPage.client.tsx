"use client";

import {
  Alert,
  Box,
  CloseButton,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useElementSize } from "@mantine/hooks";
import { IconAlertCircle } from "@tabler/icons-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, type ReactNode } from "react";

import type { ChangeFiles } from "@/lib/files/fileChanges";
import { fileHref } from "@/lib/files/fileParams";
import { hasPreview, previewHref } from "@/lib/files/filePreview";
import { filesHref, parseFilesHref } from "@/lib/files/filesView";
import { findFolders, nameOf, TOP_FOLDER } from "@/lib/files/fileTree";
import type { FileId, FilesPageData } from "@/lib/files/model";
import { EntitySubpageHeader } from "@/components/entities/page/EntitySubpageHeader.client";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { FileDropArea } from "@/components/entities/upload/FileDropArea.client";
import { UploadFilesButton } from "@/components/entities/upload/UploadFilesButton.client";
import classes from "./EntityFilesPage.module.css";
import { FileDetails } from "./FileDetails.client";
import { FilePreviewDialog } from "./FilePreviewDialog.client";
import { FolderTree } from "./FolderTree.client";
import { NewFolderButton } from "./NewFolderButton.client";
import { FolderInAddressContext } from "./useOpenFolder";

export interface EntityFilesPageProps {
  data: FilesPageData;
  breadcrumbs: ReactNode;
  /** Changes the files; without it, the server does. */
  onChange?: ChangeFiles;
  /** Address of the image of a file; without it, from the server. */
  imageHref?: (file: FileId) => string;
  /** Changes the address; the page has all files, so nothing is loaded. */
  onNavigate?: (href: string) => void;
}

/** Room for the details next to the folders and the list, in pixels. */
const WIDTH_WITH_DETAILS = 1000;

const pushHref = (href: string) => window.history.pushState(null, "", href);

/**
 * Page with all files of an object, a collection, or a dataset: the folders, the
 * files of the open one, and the details of a file. The address names the folder
 * and the file, so both can be shared, and the browser can go back.
 */
export function EntityFilesPage({
  data,
  breadcrumbs,
  onChange,
  imageHref = previewHref,
  onNavigate = pushHref,
}: EntityFilesPageProps) {
  const { kind, permId, files, canUpload, filesError } = data;
  const { ref, width } = useElementSize();
  const address = parseFilesHref(usePathname(), useSearchParams());
  const folders = useMemo(
    () => findFolders(files, data.folders),
    [files, data.folders],
  );
  const isFolderThere =
    address.folder === TOP_FOLDER || folders.includes(address.folder);
  const folder = isFolderThere ? address.folder : TOP_FOLDER;
  const file = files.find(({ path }) => path === address.file);
  const missing = isFolderThere ? !file && address.file : address.folder;

  const hrefOf = (next: string) => filesHref(kind, permId, next);
  const openFolder = (next: string) => onNavigate(hrefOf(next));
  const select = (path: string | null) =>
    onNavigate(filesHref(kind, permId, folder, path));

  const owner = kind === "DATASET" ? null : { kind, permId };
  const uploadProps = canUpload &&
    owner &&
    !filesError && { owner, files, folders: data.folders };

  const table = (
    <FileTable
      // The search is for one folder.
      key={folder}
      kind={kind}
      ownerPermId={permId}
      files={files}
      folders={data.folders}
      canOrganise={data.canOrganise}
      onChange={onChange}
      selected={file?.path}
      onSelect={select}
    />
  );
  const fileId = file && {
    ownerKind: kind,
    ownerPermId: permId,
    path: file.path,
  };
  const details = fileId && {
    file,
    src: hasPreview(file, kind) ? imageHref(fileId) : undefined,
    downloadHref: fileHref(fileId),
  };
  // Before the width is known, neither the panel nor the dialog.
  const isWide = width >= WIDTH_WITH_DETAILS;

  return (
    <FolderInAddressContext value={{ folder, setFolder: openFolder, hrefOf }}>
      <Stack gap="md" ref={ref} className={classes.page}>
        {/* Where the entity is. */}
        {breadcrumbs}
        {/* What the page is, buttons to add files, and the way back. */}
        <EntitySubpageHeader
          title="Files"
          kind={kind}
          permId={permId}
          code={data.code}
          name={data.name}
          actions={
            uploadProps && (
              <>
                <NewFolderButton {...uploadProps} onChange={onChange} />
                <UploadFilesButton {...uploadProps} />
              </>
            )
          }
        />
        {/* What the address names, but is gone. */}
        {missing && !filesError && (
          <Alert color="warning" icon={<IconAlertCircle aria-hidden />}>
            {nameOf(missing)} is not here. It may have been moved, renamed, or
            deleted.
          </Alert>
        )}
        {filesError ? (
          <Alert
            color="danger"
            icon={<IconAlertCircle aria-hidden />}
            title="Could not be loaded"
          >
            {filesError}
          </Alert>
        ) : (
          <div
            className={classes.columns}
            data-tree={folders.length > 0 || undefined}
            data-details={(isWide && details !== undefined) || undefined}
          >
            {/* All folders, where there is room for them. */}
            {folders.length > 0 && (
              <Box className={classes.tree}>
                <FolderTree
                  folders={folders}
                  folder={folder}
                  hrefOf={hrefOf}
                  onOpen={openFolder}
                />
              </Box>
            )}
            {/* The files of the open folder. */}
            <Box miw={0}>
              {uploadProps ? (
                <FileDropArea {...uploadProps}>{table}</FileDropArea>
              ) : files.length + folders.length > 0 ? (
                table
              ) : (
                <Text size="sm" c="dimmed">
                  No files
                </Text>
              )}
            </Box>
            {/* The chosen file, next to the list or in a dialog. */}
            {details && isWide && (
              <Paper
                component="aside"
                aria-label="Details"
                withBorder
                p="md"
                className={classes.details}
              >
                <Group justify="space-between" wrap="nowrap" mb="sm">
                  <Title order={2} size="h4" className={classes.name}>
                    {details.file.name}
                  </Title>
                  <CloseButton
                    aria-label="Close details"
                    onClick={() => select(null)}
                  />
                </Group>
                <FileDetails {...details} />
              </Paper>
            )}
            {details && width > 0 && !isWide && (
              <FilePreviewDialog
                opened
                onClose={() => select(null)}
                {...details}
              />
            )}
          </div>
        )}
      </Stack>
    </FolderInAddressContext>
  );
}
