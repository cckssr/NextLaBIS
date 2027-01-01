"use client";

import {
  ActionIcon,
  Anchor,
  Breadcrumbs,
  Checkbox,
  Group,
  Stack,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconDownload,
  IconFile,
  IconFolder,
  IconPhoto,
  IconSearch,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { LIST_PAGE_SIZE } from "@/lib/entities/entityList";
import type {
  ChangeFiles,
  FileChange,
  FileChangeResult,
} from "@/lib/files/fileChanges";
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
import {
  describePaths,
  findMoveTargets,
  planMoves,
  runFileChanges,
  withoutNested,
} from "@/lib/files/severalFiles";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatDay } from "@/lib/utils/datetimeFunctions";
import { formatFileSize } from "@/lib/utils/formatFileSize";
import { formatCount } from "@/lib/utils/pluralize";
import { filterRows, type TableRow } from "@/lib/utils/tableRows";
import { DeletedNotice } from "@/components/entities/actions/DeletedNotice.client";
import { FileActionMenu } from "@/components/entities/files/FileActionMenu.client";
import { FileDragHandle } from "@/components/entities/files/FileDragHandle.client";
import { FileNameDialog } from "@/components/entities/files/FileNameDialog.client";
import { FileSelectionBar } from "@/components/entities/files/FileSelectionBar.client";
import { FilePreviewDialog } from "@/components/entities/files/FilePreviewDialog.client";
import { MoveFileDialog } from "@/components/entities/files/MoveFileDialog.client";
import {
  dropFolderProps,
  useFileRowDrag,
} from "@/components/entities/files/useFileRowDrag";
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
 * - Several files and folders can be selected, and moved or deleted together.
 * - They can also be dragged on a folder, in the list or in the path above it.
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
  /** What the dialog moves. */
  const [moved, setMoved] = useState<readonly string[]>([]);
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  /** While the selection is deleted: how many are in the trash. */
  const [deleted, setDeleted] = useState<number | null>(null);

  const folders = useMemo(
    () => findFolders(files, namedFolders),
    [files, namedFolders],
  );
  const folder = closestFolder(
    chosen ?? (kind === "DATASET" ? firstFolderWithChoice(files) : TOP_FOLDER),
    folders,
  );
  const isSearching = search.trim() !== "";
  const isFolder = folders.includes(target);

  const toFileId = (path: string): FileId => ({
    ownerKind: kind,
    ownerPermId,
    path,
  });

  function openFolder(path: string) {
    setFolder(path);
    setSearch("");
    setMarked(new Set());
  }

  const folderLink = useFolderLink(openFolder);

  function openDialog(name: typeof dialog, path: string) {
    setTarget(path);
    setDialog(name);
  }

  /** One after the other; the page then shows the files as they are. */
  async function change(
    changes: readonly FileChange[],
    onProgress?: (done: number) => void,
  ) {
    if (kind === "DATASET")
      return { done: [], error: "Datasets never change." };
    const owner = { kind, permId: ownerPermId };
    const result = await runFileChanges(
      changes,
      (next) => onChange(owner, next),
      onProgress,
    );
    // The details of a file that is not there any more.
    if (
      selected &&
      result.done.some(
        ({ change: { path } }) => selected === path || isWithin(selected, path),
      )
    )
      onSelect?.(null);
    if (result.done.length > 0) router.refresh();
    return result;
  }

  async function handleRename(name: string): Promise<FileChangeResult> {
    const to = `${parentFolder(target)}/${name}`;
    const { error } = await change([{ type: "move", path: target, to }]);
    return error ? { ok: false, error } : { ok: true };
  }

  /** Says what has happened, with an undo. The last change is undone first. */
  function showUndo(
    paths: readonly string[],
    undo: readonly FileChange[],
    text?: { done: string; undone: string },
  ) {
    if (undo.length === 0) return;
    let left = undo.toReversed();
    const notice = {
      id: `changed-${ownerPermId}-${left[0].path}`,
      ...DONE,
      autoClose: UNDO_TIME_MS,
      message: (
        <DeletedNotice
          code={describePaths(paths)}
          {...text}
          onUndo={handleUndo}
        />
      ),
    };
    async function handleUndo(): Promise<FileChangeResult> {
      // Nothing may close it before there is an answer.
      notifications.update({ ...notice, autoClose: false });
      const undone = await change(left);
      // Another try goes on where this one stopped.
      left = left.slice(undone.done.length);
      if (undone.error) return { ok: false, error: undone.error };
      notifications.update(notice);
      return { ok: true };
    }
    notifications.show(notice);
  }

  async function moveInto(
    paths: readonly string[],
    to: string,
  ): Promise<FileChangeResult> {
    const plan = planMoves(paths, to, [
      ...files.map(({ path }) => path),
      ...folders,
    ]);
    if (!plan.ok) return plan;
    const { done, error } = await change(plan.moves);
    const arrived = done.map(({ change: { path } }) => path);
    setMarked((all) => new Set([...all].filter((p) => !arrived.includes(p))));
    setMoved(paths.filter((path) => !arrived.includes(path)));
    showUndo(
      arrived,
      arrived.map((path) => ({
        type: "move",
        path: `${to}/${nameOf(path)}`,
        to: path,
      })),
      {
        done: `moved to ${to.slice(1) || "the top level"}`,
        undone: "moved back",
      },
    );
    if (!error) return { ok: true };
    return {
      ok: false,
      error:
        done.length > 0
          ? `${formatCount(done.length, "item")} moved, then it stopped. ${error}`
          : error,
    };
  }

  const startDrag = useFileRowDrag(async (paths, to) => {
    const id = `moving-${ownerPermId}`;
    notifications.show({
      id,
      loading: true,
      autoClose: false,
      withCloseButton: false,
      message: `Moving ${describePaths(paths)}`,
    });
    const result = await moveInto(paths, to);
    notifications.hide(id);
    if (!result.ok)
      notifications.show({
        color: "danger",
        title: `${describePaths(paths)} could not be moved`,
        message: result.error,
      });
  });

  async function handleDelete(
    paths: readonly string[],
    onProgress?: (done: number) => void,
  ) {
    const { done, error } = await change(
      paths.map((path) => ({ type: "trash", path })),
      onProgress,
    );
    if (error)
      notifications.show({
        color: "danger",
        title: `${describePaths(paths.slice(done.length))} ${paths.length - done.length === 1 ? "was" : "were"} not deleted`,
        message: error,
      });
    showUndo(
      paths.slice(0, done.length),
      done.flatMap(({ change: { path }, trashPath }): FileChange[] =>
        trashPath ? [{ type: "restore", path: trashPath, to: path }] : [],
      ),
    );
  }

  async function handleDeleteSelected() {
    setDeleted(0);
    await handleDelete(withoutNested(markedPaths), setDeleted);
    setDeleted(null);
    setMarked(new Set());
  }

  function openMove(paths: readonly string[]) {
    setMoved(paths);
    setDialog("move");
  }

  // Number and size of the files in each folder, at any depth.
  const contents = useMemo(() => {
    const all = new Map<string, { count: number; size: number }>();
    for (const { path, size = 0 } of files)
      for (const name of pathOfFolders(parentFolder(path))) {
        const sum = all.get(name) ?? { count: 0, size: 0 };
        all.set(name, { count: sum.count + 1, size: sum.size + size });
      }
    return all;
  }, [files]);
  // Of the open folder; the search shows from which folder a file is.
  const rows = useMemo((): TableRow[] => {
    const isInside = (path: string) =>
      isSearching ? isWithin(path, folder) : parentFolder(path) === folder;
    return [
      ...folders.filter(isInside).map((path) => {
        const { count, size } = contents.get(path) ?? { count: 0, size: 0 };
        return {
          path,
          name: path.slice(folder.length + 1),
          isFolder: true,
          size,
          sizeText: formatCount(count, "file"),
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
  }, [files, folders, folder, contents, isSearching, locale, timeZone]);
  const images = useMemo(
    () =>
      new Set(
        files.filter((file) => hasPreview(file, kind)).map(({ path }) => path),
      ),
    [files, kind],
  );
  // Only what the list shows, on any page, so that nothing else is deleted.
  const found = useMemo(
    () =>
      filterRows(rows, search, [{ key: "name" }]).map(({ path }) =>
        String(path),
      ),
    [rows, search],
  );
  const markedPaths = found.filter((path) => marked.has(path));

  function mark(paths: readonly string[], isMarked: boolean) {
    const next = new Set(marked);
    paths.forEach((path) => (isMarked ? next.add(path) : next.delete(path)));
    setMarked(next);
  }

  /** With a selected row, all others go as well. */
  const withSelection = (path: string) =>
    marked.has(path) ? withoutNested(markedPaths) : [path];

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

  const renderActions = ({ path: value, isFolder: hasNoFile }: TableRow) => {
    const path = String(value);
    return (
      <Group gap={0} wrap="nowrap" justify="flex-end">
        {/* openBIS has no download of a whole folder. */}
        {!hasNoFile && (
          <ActionIcon
            component="a"
            href={fileHref(toFileId(path))}
            download
            variant="subtle"
            color="gray"
            aria-label={`Download ${nameOf(path)}`}
          >
            <IconDownload size={18} stroke={1.5} aria-hidden />
          </ActionIcon>
        )}
        {/* Everything else. */}
        {canOrganise && (
          <FileActionMenu
            name={nameOf(path)}
            onRename={() => openDialog("rename", path)}
            onMove={() => openMove([path])}
            onDelete={() => void handleDelete([path])}
          />
        )}
      </Group>
    );
  };

  const columns: ColumnDef[] = [
    // Narrow enough for a phone, where the size still fits.
    { key: "name", label: "Name", minWidth: 140, render: renderName },
    {
      key: "size",
      label: "Size",
      displayKey: "sizeText",
      minWidth: 88,
      searchable: false,
    },
  ];
  // The files of datasets have no dates.
  if (files.some(({ lastModified }) => lastModified))
    columns.push({
      key: "modified",
      label: "Last modified",
      displayKey: "modifiedDay",
      searchable: false,
    });
  columns.push({
    key: "menu",
    label: "Actions",
    searchable: false,
    hiddenLabel: true,
    sticky: true,
    sortable: false,
    width: 1,
    minWidth: 1,
    render: renderActions,
  });

  const previewed = files.find(({ path }) => path === target);
  if (canOrganise)
    columns.unshift({
      key: "path",
      label: "Selected",
      heading: (
        <Checkbox
          size="xs"
          aria-label="Select all"
          // Above the other checkboxes, which have a handle before them.
          ms={{ base: 0, xs: 26 }}
          checked={
            markedPaths.length > 0 && markedPaths.length === found.length
          }
          indeterminate={
            markedPaths.length > 0 && markedPaths.length < found.length
          }
          disabled={found.length === 0 || deleted !== null}
          onChange={(event) => mark(found, event.currentTarget.checked)}
        />
      ),
      searchable: false,
      sortable: false,
      width: 1,
      minWidth: 1,
      render: ({ path: value }) => {
        const path = String(value);
        return (
          <Group gap={4} wrap="nowrap">
            {/* Drags the row, or all selected ones. */}
            <FileDragHandle
              name={nameOf(path)}
              onDragStart={(event) => {
                const paths = withSelection(path);
                startDrag(event, paths, findMoveTargets(paths, folders));
              }}
              onClick={() => openMove(withSelection(path))}
              disabled={deleted !== null}
            />
            <Checkbox
              size="xs"
              aria-label={`Select ${nameOf(path)}`}
              checked={marked.has(path)}
              disabled={deleted !== null}
              onChange={(event) => mark([path], event.currentTarget.checked)}
            />
          </Group>
        );
      },
    });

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
              <Anchor
                key={path}
                {...dropFolderProps(path)}
                {...folderLink(path)}
              >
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
        rowProps={({ path, isFolder: isTarget }) =>
          isTarget ? dropFolderProps(String(path)) : undefined
        }
        pageSize={LIST_PAGE_SIZE}
        listKey={folder}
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
      {/* What can be done with the selected files and folders. */}
      {markedPaths.length > 0 && (
        <FileSelectionBar
          count={
            deleted === null
              ? markedPaths.length
              : withoutNested(markedPaths).length
          }
          deleted={deleted}
          onMove={() => openMove(withoutNested(markedPaths))}
          onDelete={() => void handleDeleteSelected()}
          onClear={() => setMarked(new Set())}
        />
      )}
      {/* Dialogs. */}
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
        onSave={handleRename}
      />
      <MoveFileDialog
        opened={dialog === "move"}
        onClose={closeDialog}
        paths={moved}
        folders={folders}
        onMove={(to) => moveInto(moved, to)}
      />
    </Stack>
  );
}
