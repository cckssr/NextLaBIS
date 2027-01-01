"use client";

import { Anchor, Breadcrumbs, Group, Stack, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconFile,
  IconFolder,
  IconPhoto,
  IconSearch,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type { ChangeFiles, FileChange } from "@/lib/files/fileChanges";
import { fileHref } from "@/lib/files/fileParams";
import { hasPreview, previewHref } from "@/lib/files/filePreview";
import {
  closestFolder,
  findFolders,
  firstFolderWithChoice,
  isWithin,
  nameOf,
  parentFolder,
  pathOfFolders,
  TOP_FOLDER,
} from "@/lib/files/fileTree";
import type { FileId, FileOwnerKind } from "@/lib/files/model";
import { filesHref } from "@/lib/files/filesView";
import { requestFileChange } from "@/lib/files/requestFileChange";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { formatFileSize } from "@/lib/utils/formatFileSize";
import { formatCount } from "@/lib/utils/pluralize";
import type { TableRow } from "@/lib/utils/tableRows";
import { DeletedNotice } from "@/components/entities/actions/DeletedNotice.client";
import { FileActionMenu } from "@/components/entities/files/FileActionMenu.client";
import { FileNameDialog } from "@/components/entities/files/FileNameDialog.client";
import { FilePreviewDialog } from "@/components/entities/files/FilePreviewDialog.client";
import { MoveFileDialog } from "@/components/entities/files/MoveFileDialog.client";
import {
  inPageLink,
  useFolderLink,
  useOpenFolder,
} from "@/components/entities/files/useOpenFolder";
import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import { ROWS_WITHOUT_SEARCH } from "./searchThreshold";

export interface FileTableProps {
  /** Files of one owner, without folders. */
  files: readonly OpenbisFile[];
  /** Paths of its folders; those of `files` need not be among them. */
  folders?: readonly string[];
  /** Kind and permId of the owner. */
  kind: FileOwnerKind;
  ownerPermId: string;
  /** Offer to rename, move, and delete; never for datasets. @default false */
  canOrganise?: boolean;
  /** Changes the files; without it, the server does. */
  onChange?: ChangeFiles;
  /** Address of the image of a file; without it, from the server. */
  imageHref?: (file: FileId) => string;
  /** The file whose details are shown next to the table. */
  selected?: string;
  /**
   * Shows the details of a file, or of none. Without it, a click on a name
   * shows an image, and downloads any other file.
   */
  onSelect?: (path: string | null) => void;
}

/** Time to undo a deletion, as for entities. */
const UNDO_TIME_MS = 10_000;

const DONE = {
  color: "success",
  icon: <IconCheck size={16} aria-hidden />,
} as const;

/**
 * Files of an object, collection, or dataset, one folder at a time.
 *
 * - A file is downloaded by a click on its name; an image is shown first.
 * - The search also finds files in the folders of the open one.
 * - Deleted files go to the trash, with an undo.
 *
 * The section around it shows the number of files and the empty state.
 */
export function FileTable({
  files,
  folders: namedFolders,
  kind,
  ownerPermId,
  canOrganise = false,
  onChange = requestFileChange,
  imageHref = previewHref,
  selected,
  onSelect,
}: FileTableProps) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const router = useRouter();
  const [chosen, setFolder] = useOpenFolder(ownerPermId);
  const [search, setSearch] = useState("");
  /** What a dialog is about; it stays while the dialog closes. */
  const [target, setTarget] = useState("");
  const [dialog, setDialog] = useState<"preview" | "rename" | "move" | null>(
    null,
  );

  const folders = useMemo(
    () => findFolders(files, namedFolders),
    [files, namedFolders],
  );
  const folder = closestFolder(
    chosen ?? (kind === "DATASET" ? firstFolderWithChoice(files) : TOP_FOLDER),
    folders,
  );
  const isSearching = search.trim() !== "";
  const isInside = (path: string) =>
    isSearching ? isWithin(path, folder) : parentFolder(path) === folder;
  const isFolder = folders.includes(target);

  const toFileId = (path: string): FileId => ({
    ownerKind: kind,
    ownerPermId,
    path,
  });

  function openFolder(path: string) {
    setFolder(path);
    setSearch("");
  }

  const folderLink = useFolderLink(openFolder);

  function openDialog(name: typeof dialog, path: string) {
    setTarget(path);
    setDialog(name);
  }

  /** Shows the files as they are afterwards. */
  async function change(next: FileChange) {
    if (kind === "DATASET")
      return { ok: false as const, error: "Datasets never change." };
    const result = await onChange({ kind, permId: ownerPermId }, next);
    if (!result.ok) return result;
    // The details of a file that is not there any more.
    if (selected && (selected === next.path || isWithin(selected, next.path)))
      onSelect?.(null);
    router.refresh();
    return result;
  }

  const moveTo = (to: string) => change({ type: "move", path: target, to });

  async function handleDelete(path: string) {
    const result = await change({ type: "trash", path });
    const name = nameOf(path);
    if (!result.ok) {
      notifications.show({
        color: "danger",
        title: `${name} was not deleted`,
        message: result.error,
      });
      return;
    }
    const { trashPath } = result;
    if (!trashPath) return;
    const notice = {
      id: `deleted-${ownerPermId}-${trashPath}`,
      ...DONE,
      autoClose: UNDO_TIME_MS,
      message: <DeletedNotice code={name} onUndo={handleUndo} />,
    };
    async function handleUndo() {
      // Nothing may close it before there is an answer.
      notifications.update({ ...notice, autoClose: false });
      const undone = await change({
        type: "restore",
        path: trashPath!,
        to: path,
      });
      if (undone.ok) notifications.update(notice);
      return undone;
    }
    notifications.show(notice);
  }

  // Of the open folder; the search shows from which folder a file is.
  const rows: TableRow[] = [
    ...folders.filter(isInside).map((path) => {
      const inside = files.filter((file) => isWithin(file.path, path));
      const size = inside.reduce((sum, file) => sum + (file.size ?? 0), 0);
      return {
        path,
        name: path.slice(folder.length + 1),
        isFolder: true,
        size,
        sizeText: formatCount(inside.length, "file"),
        modified: "",
        modifiedDay: "",
        menu: "",
      };
    }),
    ...files
      .filter(({ path }) => isInside(path))
      .map(({ path, size, lastModified }) => ({
        path,
        name: path.slice(folder.length + 1),
        isFolder: false,
        // Files of unknown size come first.
        size: size ?? -1,
        sizeText: size === undefined ? "" : formatFileSize(size, locale),
        // Sorts correctly as text, unlike the day as shown.
        modified: lastModified?.toISOString() ?? "",
        modifiedDay: lastModified
          ? formatDay(lastModified, locale, timeZone)
          : "",
        menu: "",
      })),
  ];
  const images = new Set(
    files.filter((file) => hasPreview(file, kind)).map(({ path }) => path),
  );

  /** The name opens a folder, shows an image, or downloads a file. */
  function renderName({ path: value, name, isFolder: opensFolder }: TableRow) {
    const path = String(value);
    const isImage = images.has(path);
    const isSelected = path === selected;
    const Icon = opensFolder ? IconFolder : isImage ? IconPhoto : IconFile;
    const link = {
      inherit: true,
      fw: isSelected ? 700 : 500,
      "aria-current": isSelected || undefined,
      ta: "start",
      style: { overflowWrap: "anywhere" },
    } as const;
    return (
      <Group gap="xs" wrap="nowrap">
        <Icon size={18} stroke={1.5} aria-hidden style={{ flex: "none" }} />
        {opensFolder ? (
          <Anchor {...link} {...folderLink(path)}>
            {name}
          </Anchor>
        ) : onSelect ? (
          <Anchor
            {...link}
            {...inPageLink(filesHref(kind, ownerPermId, folder, path), () =>
              onSelect(path),
            )}
          >
            {name}
          </Anchor>
        ) : isImage ? (
          <Anchor
            {...link}
            component="button"
            type="button"
            onClick={() => openDialog("preview", path)}
          >
            {name}
          </Anchor>
        ) : (
          <Anchor {...link} href={fileHref(toFileId(path))} download>
            {name}
          </Anchor>
        )}
      </Group>
    );
  }

  const renderMenu = ({ path: value, isFolder: hasNoFile }: TableRow) => {
    const path = String(value);
    return (
      <FileActionMenu
        name={nameOf(path)}
        downloadHref={hasNoFile ? undefined : fileHref(toFileId(path))}
        onRename={() => openDialog("rename", path)}
        onMove={() => openDialog("move", path)}
        onDelete={() => void handleDelete(path)}
      />
    );
  };

  const columns: ColumnDef[] = [
    { key: "name", label: "Name", minWidth: 200, render: renderName },
    { key: "size", label: "Size", displayKey: "sizeText" },
  ];
  // The files of datasets have no dates.
  if (files.some(({ lastModified }) => lastModified))
    columns.push({
      key: "modified",
      label: "Last modified",
      displayKey: "modifiedDay",
    });
  if (canOrganise)
    columns.push({
      key: "menu",
      label: "Actions",
      hiddenLabel: true,
      sticky: true,
      sortable: false,
      width: 1,
      minWidth: 1,
      render: renderMenu,
    });

  const previewed = files.find(({ path }) => path === target);
  const closeDialog = () => setDialog(null);
  const searchLabel = folder ? "Search in this folder" : "Search files";

  return (
    <Stack gap="sm">
      {/* Path of the open folder. */}
      {folder && (
        <Breadcrumbs component="nav" aria-label="Folder">
          {[TOP_FOLDER, ...pathOfFolders(folder)].map((path) =>
            path === folder ? (
              <span
                key={path}
                aria-current="true"
                style={{ overflowWrap: "anywhere", whiteSpace: "normal" }}
              >
                {nameOf(path)}
              </span>
            ) : (
              <Anchor key={path} {...folderLink(path)}>
                {path ? nameOf(path) : "All files"}
              </Anchor>
            ),
          )}
        </Breadcrumbs>
      )}
      {/* Folders and files in it. */}
      <SortableTable
        data={rows}
        columns={columns}
        rowKey="path"
        firstKey="isFolder"
        emptyMessage={isSearching ? "Nothing found" : "This folder is empty"}
        searchValue={search}
        showSearch={false}
        searchInput={
          files.length > ROWS_WITHOUT_SEARCH ? (
            <TextInput
              placeholder={searchLabel}
              aria-label={searchLabel}
              mb="md"
              leftSection={<IconSearch size={16} stroke={1.5} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
          ) : undefined
        }
        highlightOnHover
      />
      {/* Dialogs, each about one file or folder. */}
      {previewed && (
        <FilePreviewDialog
          opened={dialog === "preview"}
          onClose={closeDialog}
          file={previewed}
          src={imageHref(toFileId(target))}
          downloadHref={fileHref(toFileId(target))}
        />
      )}
      <FileNameDialog
        opened={dialog === "rename"}
        onClose={closeDialog}
        title={isFolder ? "Rename folder" : "Rename file"}
        action="Rename"
        name={nameOf(target)}
        taken={[...files.map(({ path }) => path), ...folders]
          .filter((path) => parentFolder(path) === parentFolder(target))
          .map(nameOf)}
        onSave={(name) => moveTo(`${parentFolder(target)}/${name}`)}
      />
      <MoveFileDialog
        opened={dialog === "move"}
        onClose={closeDialog}
        path={target}
        folders={folders}
        onMove={(to) => moveTo(`${to}/${nameOf(target)}`)}
      />
    </Stack>
  );
}
