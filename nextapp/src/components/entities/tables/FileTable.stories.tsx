import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, mocked, screen, waitFor, within } from "storybook/test";

import type { ChangeFiles } from "@/lib/files/fileChanges";
import { fileHref } from "@/lib/files/fileParams";
import { afsFiles } from "@/lib/mocks/entityShapes/entityShapeCases";
import { mockImageHref } from "@/lib/mocks/mockUploads";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { resetOpenFolders } from "@/components/entities/files/useOpenFolder";
import { FileTable } from "./FileTable.client";

const [spectrum] = afsFiles.filter(({ directory }) => !directory);

const file = (path: string, size = 48_213): OpenbisFile => ({
  ...spectrum,
  path,
  name: path.slice(path.lastIndexOf("/") + 1),
  size,
});

const files = [
  file("/notes.txt", 830),
  file("/setup.png", 1_048_576),
  file("/spectra/pl_595nm.csv"),
  file("/spectra/raw/pl_595nm.dat"),
];

const meta = {
  title: "Entities/Tables/FileTable",
  component: FileTable,
  parameters: { nextjs: { appDirectory: true } },
  beforeEach: resetOpenFolders,
  args: {
    files,
    folders: ["/empty"],
    kind: "OBJECT",
    ownerPermId: spectrum.ownerPermId,
    onChange: fn<ChangeFiles>(async (_owner, { type }) =>
      type === "trash"
        ? { ok: true, trashPath: "/.afs.trash/notes.txt" }
        : { ok: true },
    ),
    imageHref: mockImageHref,
  },
} satisfies Meta<typeof FileTable>;

export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

/** The text of one column of every row. */
const column = (canvas: PlayContext["canvas"], index: number) =>
  canvas
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.children[index].textContent);

/** Chooses an action from the menu of a file or folder. */
async function choose(
  { canvas, userEvent }: PlayContext,
  name: string,
  action: string,
) {
  await userEvent.click(
    canvas.getByRole("button", { name: `Actions for ${name}` }),
  );
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
}

/** Drags the handle of a row on a target, as the browser does. */
function dragRow(canvas: PlayContext["canvas"], name: string, to: Element) {
  const dataTransfer = new DataTransfer();
  const handle = canvas.getByRole("button", { name: `Move ${name}` });
  const send = (type: string, target: Element) =>
    target.dispatchEvent(
      new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }),
    );
  send("dragstart", handle);
  // The browser only drops where this was prevented.
  if (!send("dragover", to)) send("drop", to);
  send("dragend", handle);
}

/** Folders come first. Without the right to change files, there is only the download. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(column(canvas, 0)).toEqual([
      "empty",
      "spectra",
      "notes.txt",
      "setup.png",
    ]);
    await expect(canvas.queryByRole("button", { name: /^Actions/ })).toBeNull();
    await expect(
      canvas
        .getAllByRole("link", { name: /^Download/ })
        .map((link) => link.getAttribute("aria-label")),
    ).toEqual(["Download notes.txt", "Download setup.png"]);
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "spectra" }));
    await expect(column(canvas, 0)).toEqual(["raw", "pl_595nm.csv"]);
    const link = canvas.getByRole("link", { name: "pl_595nm.csv" });
    await expect(link).toHaveAttribute("download");
    await expect(link).toHaveAttribute(
      "href",
      fileHref({
        ownerKind: "OBJECT",
        ownerPermId: spectrum.ownerPermId,
        path: "/spectra/pl_595nm.csv",
      }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "raw" }));
    await userEvent.click(canvas.getByRole("button", { name: "All files" }));
    await expect(canvas.queryByRole("navigation")).toBeNull();
  },
};

/** Sizes are written in the display locale, but sorted as numbers. */
export const SortedBySize: Story = {
  args: { files: [...files, file("/a.csv")], folders: [] },
  globals: { locale: "de-DE" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Size" }));
    await expect(column(canvas, 1)).toEqual([
      "2 files",
      "830 Byte",
      "48,2 kB",
      "1 MB",
    ]);
  },
};

/** Without any date, as in datasets, there is no column for it. */
export const UnknownSizeAndDate: Story = {
  args: {
    files: [{ ...spectrum, size: undefined, lastModified: undefined }],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("columnheader")).toHaveLength(3);
  },
};

/** An image opens in a dialog instead of being downloaded. */
export const ImagePreview: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "setup.png" }));
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "setup.png" })).toBeVisible(),
    );
  },
};

/** The rows have a menu to rename, move, and delete. */
export const Organised: Story = {
  args: { canOrganise: true },
  play: async (context) => {
    const { userEvent, args } = context;
    await choose(context, "spectra", "Rename");
    const dialog = within(
      await screen.findByRole("dialog", { name: "Rename folder" }),
    );
    const name = dialog.getByRole("textbox", { name: "Name" });
    await userEvent.clear(name);
    await userEvent.type(name, "pl{Enter}");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith(
        { kind: "OBJECT", permId: args.ownerPermId },
        { type: "move", path: "/spectra", to: "/pl" },
      ),
    );
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** Nothing asks before, because the notification has an undo. */
export const DeletedWithUndo: Story = {
  args: { canOrganise: true },
  play: async (context) => {
    const { userEvent, args } = context;
    await choose(context, "notes.txt", "Delete");
    await screen.findByText("notes.txt moved to the trash");
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await expect(
      await screen.findByText("notes.txt restored"),
    ).toBeInTheDocument();
    await expect(args.onChange).toHaveBeenLastCalledWith(expect.anything(), {
      type: "restore",
      path: "/.afs.trash/notes.txt",
      to: "/notes.txt",
    });
  },
};

export const DeletionRefused: Story = {
  args: {
    canOrganise: true,
    onChange: fn<ChangeFiles>(async () => ({
      ok: false,
      error: "You may not change these files, or they are frozen.",
    })),
  },
  play: async (context) => {
    await choose(context, "notes.txt", "Delete");
    await expect(
      await screen.findByText("notes.txt was not deleted"),
    ).toBeInTheDocument();
    await expect(getRouter().refresh).not.toHaveBeenCalled();
  },
};

export const EmptyFolder: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "empty" }));
    await expect(canvas.getByText("This folder is empty")).toBeVisible();
  },
};

/** Datasets start in the first folder with a choice, and never change. */
export const DatasetFolders: Story = {
  args: {
    kind: "DATASET",
    folders: undefined,
    files: [
      file("/original/DEFAULT/a.csv"),
      file("/original/DEFAULT/day_1/b.csv"),
    ],
  },
  play: async ({ canvas }) => {
    await expect(column(canvas, 0)).toEqual(["day_1", "a.csv"]);
    await expect(
      canvas.getByRole("button", { name: "original" }),
    ).toBeVisible();
  },
};

/** Several files and folders are deleted together, and restored together. */
export const SelectedDeleted: Story = {
  args: {
    canOrganise: true,
    onChange: fn<ChangeFiles>(async (_owner, { type, path }) =>
      type === "trash"
        ? { ok: true, trashPath: `/.afs.trash${path}` }
        : { ok: true },
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    const tick = (name: string) =>
      userEvent.click(canvas.getByRole("checkbox", { name }));
    await tick("Select all");
    await expect(canvas.getByText("4 selected")).toBeVisible();
    await tick("Select empty");
    await tick("Select setup.png");
    await expect(
      canvas.getByRole("checkbox", { name: "Select all" }),
    ).toBePartiallyChecked();
    await userEvent.click(canvas.getByRole("button", { name: "Delete" }));
    await screen.findByText("2 items moved to the trash");
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.queryByText(/selected$/)).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await expect(
      await screen.findByText("2 items restored"),
    ).toBeInTheDocument();
    await expect(
      mocked(args.onChange!).mock.calls.map(([, { type, path }]) => [
        type,
        path,
      ]),
    ).toEqual([
      ["trash", "/spectra"],
      ["trash", "/notes.txt"],
      ["restore", "/.afs.trash/notes.txt"],
      ["restore", "/.afs.trash/spectra"],
    ]);
  },
};

/** What was deleted before the refusal can still be restored. */
export const SelectedDeletionStopped: Story = {
  args: {
    canOrganise: true,
    onChange: fn<ChangeFiles>(async (_owner, { path }) =>
      path === "/notes.txt"
        ? { ok: false, error: "You may not change these files." }
        : { ok: true, trashPath: `/.afs.trash${path}` },
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all" }));
    await userEvent.click(canvas.getByRole("button", { name: "Delete" }));
    await expect(
      await screen.findByText("2 items were not deleted"),
    ).toBeInTheDocument();
    await expect(
      screen.getByText("2 items moved to the trash"),
    ).toBeInTheDocument();
  },
};

/** A row goes into the folder on which it is dropped, with an undo. */
export const DraggedIntoFolder: Story = {
  args: { canOrganise: true },
  play: async ({ canvas, userEvent, args }) => {
    // Not on a file, and a folder not on itself.
    dragRow(canvas, "notes.txt", canvas.getByText("setup.png"));
    dragRow(canvas, "spectra", canvas.getByText("spectra"));
    await expect(args.onChange).not.toHaveBeenCalled();
    dragRow(canvas, "notes.txt", canvas.getByText("spectra"));
    await screen.findByText("notes.txt moved to spectra");
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await screen.findByText("notes.txt moved back");
    await expect(
      mocked(args.onChange!).mock.calls.map(([, change]) => change),
    ).toEqual([
      { type: "move", path: "/notes.txt", to: "/spectra/notes.txt" },
      { type: "move", path: "/spectra/notes.txt", to: "/notes.txt" },
    ]);
  },
};

/** Out of a folder: on the path above the list. Selected rows go together. */
export const DraggedOut: Story = {
  args: { canOrganise: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "spectra" }));
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all" }));
    dragRow(
      canvas,
      "pl_595nm.csv",
      canvas.getByRole("button", { name: "All files" }),
    );
    await screen.findByText("2 items moved to the top level");
    await expect(
      mocked(args.onChange!).mock.calls.map(([, change]) => change),
    ).toEqual([
      { type: "move", path: "/spectra/raw", to: "/raw" },
      { type: "move", path: "/spectra/pl_595nm.csv", to: "/pl_595nm.csv" },
    ]);
  },
};

/** The folders into which the file can go are marked. */
export const Dragging: Story = {
  args: { canOrganise: true },
  play: async ({ canvas }) => {
    const send = (type: string, target: Element) =>
      target.dispatchEvent(
        new DragEvent(type, {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer(),
        }),
      );
    send("dragstart", canvas.getByRole("button", { name: "Move notes.txt" }));
    send("dragover", canvas.getByText("spectra"));
    await expect(canvas.getByText("spectra").closest("tr")).toHaveAttribute(
      "data-drop",
      "over",
    );
    await expect(canvas.getByText("empty").closest("tr")).toHaveAttribute(
      "data-drop",
      "possible",
    );
  },
};

/** A name that is taken is found before anything moves. */
export const SelectedMoved: Story = {
  args: {
    canOrganise: true,
    files: [...files, file("/spectra/notes.txt")],
  },
  play: async ({ canvas, userEvent, args }) => {
    for (const name of ["notes.txt", "setup.png"])
      await userEvent.click(
        canvas.getByRole("checkbox", { name: `Select ${name}` }),
      );
    await userEvent.click(canvas.getByRole("button", { name: "Move" }));
    const dialog = within(await screen.findByRole("dialog"));
    const moveTo = async (folder: string) => {
      await userEvent.click(dialog.getByRole("combobox"));
      await userEvent.click(
        await screen.findByRole("option", { name: folder }),
      );
      await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    };
    await moveTo("spectra");
    await expect(
      await dialog.findByText(/two with the name notes.txt/),
    ).toBeInTheDocument();
    await expect(args.onChange).not.toHaveBeenCalled();
    await moveTo("empty");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(args.onChange).toHaveBeenLastCalledWith(expect.anything(), {
      type: "move",
      path: "/setup.png",
      to: "/empty/setup.png",
    });
  },
};

/** Long lists have pages. *Select all* means all of them, or all found. */
export const ManyPages: Story = {
  args: {
    canOrganise: true,
    folders: [],
    files: Array.from({ length: 120 }, (_, index) =>
      file(`/frame_${index + 1}.tif`),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("1–100 of 120")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(column(canvas, 1)[0]).toBe("frame_101.tif");
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all" }));
    await expect(canvas.getByText("120 selected")).toBeVisible();
    await userEvent.type(canvas.getByRole("textbox"), "frame_12");
    await expect(column(canvas, 1)).toEqual(["frame_12.tif", "frame_120.tif"]);
    await expect(canvas.getByText("2 selected")).toBeVisible();
  },
};

/** The size "48.2 kB" and the date are not searched. */
export const SearchedByName: Story = {
  args: {
    folders: [],
    files: Array.from({ length: 12 }, (_, index) =>
      file(`/frame_${index}.tif`),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "kB");
    await expect(canvas.getByText("Nothing found")).toBeVisible();
  },
};

/** More than ten files can be searched, also in the folders of the open one. */
export const ManyFiles: Story = {
  args: {
    folders: [],
    files: Array.from({ length: 24 }, (_, index) =>
      file(`/${index < 12 ? "day_1" : "day_2"}/frame_${index + 1}.tif`),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "frame_24");
    await expect(column(canvas, 0)).toEqual(["day_2/frame_24.tif"]);
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(column(canvas, 0)).toEqual(["day_1", "day_2"]);
  },
};

/** Long names wrap, and the menu stays whole. */
export const LongNames: Story = {
  args: {
    canOrganise: true,
    files: [
      file(`/${"photoluminescence_".repeat(8)}595nm.csv`),
      file(`/${"measurement_series_2026_".repeat(6)}/a.csv`),
    ],
  },
  globals: { viewport: { value: "mobile1" } },
};
