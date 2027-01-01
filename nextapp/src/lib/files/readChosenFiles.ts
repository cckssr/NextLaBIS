/** Gives a file the path it has in the dropped folder. */
const withPath = (file: File, relativePath: string) =>
  Object.defineProperty(file, "relativePath", { value: relativePath });

async function readEntry(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject),
    );
    return [withPath(file, entry.fullPath)];
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const files: File[] = [];
  // The browser gives a part of a long folder at a time.
  for (;;) {
    const entries = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject),
    );
    if (entries.length === 0) return files;
    files.push(...(await Promise.all(entries.map(readEntry))).flat());
  }
}

/**
 * The files that were dropped or chosen, for `getFilesFromEvent` of a
 * `Dropzone`. Its own way of reading a folder loses files without a word:
 * Chrome leaves out names with characters that Windows does not allow, such as
 * `10:30.csv` or `what?.txt`. Here the user gets to see and rename them.
 */
export async function readChosenFiles(
  event: unknown,
): Promise<(File | DataTransferItem)[]> {
  const { type, dataTransfer, target } = event as Partial<DragEvent>;
  if (!dataTransfer)
    return [...((target as HTMLInputElement | null)?.files ?? [])];
  const items = [...dataTransfer.items].filter(({ kind }) => kind === "file");
  // While they are dragged, the browser does not show what they are.
  if (type !== "drop") return items;
  // All at once: after the first wait, the browser has emptied the list.
  const dropped = items.map((item) => ({
    entry: item.webkitGetAsEntry?.(),
    file: item.getAsFile(),
  }));
  const files = await Promise.all(
    dropped.map(({ entry, file }) =>
      entry?.isDirectory ? readEntry(entry) : file ? [file] : [],
    ),
  );
  return files.flat();
}
