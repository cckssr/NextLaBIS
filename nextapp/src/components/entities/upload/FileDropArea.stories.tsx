import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { UploadEntityFiles } from "@/lib/files/uploadFiles";
import { afsFiles } from "@/lib/mocks/entityShapes/entityShapeCases";
import { mockFile } from "@/lib/mocks/mockUploads";
import { resetOpenFolders } from "@/components/entities/files/useOpenFolder";
import { FileTable } from "@/components/entities/tables/FileTable.client";
import { FileDropArea } from "./FileDropArea.client";

const [spectrum] = afsFiles.filter(({ directory }) => !directory);
const { ownerPermId: permId } = spectrum;

const meta = {
  title: "Entities/Upload/FileDropArea",
  component: FileDropArea,
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "420px" } },
  },
  beforeEach: resetOpenFolders,
  args: {
    owner: { kind: "OBJECT", permId },
    files: [spectrum],
    onUpload: fn<UploadEntityFiles>(async () => ({ ok: true })),
    children: (
      <FileTable kind="OBJECT" ownerPermId={permId} files={[spectrum]} />
    ),
  },
} satisfies Meta<typeof FileDropArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What the browser does; `fireEvent` would leave out the files. */
function drag(
  type: "dragenter" | "dragleave" | "drop",
  dataTransfer: DataTransfer,
  target: Element = document.body,
) {
  target.dispatchEvent(
    new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }),
  );
}

function dataOf(file: File): DataTransfer {
  const data = new DataTransfer();
  data.items.add(file);
  return data;
}

/** The area as the user sees it; otherwise it is there, but hidden. */
const findArea = () => screen.queryByRole("button", { name: "Choose files" });

/** The list looks as usual, until files are dragged over the page. */
export const Default: Story = {
  play: async () => {
    await expect(findArea()).toBeNull();
  },
};

/** The whole page takes the files, wherever the list is. */
export const Dragging: Story = {
  play: async () => {
    drag("dragenter", dataOf(mockFile("a.csv")));
    await waitFor(() =>
      expect(screen.getByText("Drop here to upload")).toBeVisible(),
    );
    await expect(findArea()!.clientHeight).toBeGreaterThan(
      window.innerHeight - 50,
    );
  },
};

/** The area goes again if the files leave the page. */
export const DraggedAway: Story = {
  play: async () => {
    const files = dataOf(mockFile("a.csv"));
    drag("dragenter", files);
    await waitFor(() => expect(findArea()).toBeVisible());
    drag("dragleave", files);
    await waitFor(() => expect(findArea()).toBeNull());
  },
};

/** Dropped files are checked in the dialog, and go into the open folder. */
export const Dropped: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "spectra" }));
    const files = dataOf(new File(["1"], "b.csv"));
    drag("dragenter", files);
    drag(
      "drop",
      files,
      await screen.findByText("Drop here to upload to spectra"),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await dialog.findByText("b.csv");
    await userEvent.click(dialog.getByRole("button", { name: "Upload" }));
    await expect(args.onUpload).toHaveBeenCalledWith(
      args.owner,
      [expect.objectContaining({ path: "spectra/b.csv" })],
      expect.anything(),
    );
    // Also the area in the dialog is gone.
    await waitFor(() => expect(findArea()).toBeNull());
  },
};

/** openBIS gets folders only with their files, so there is nothing to upload. */
export const DroppedEmptyFolder: Story = {
  play: async ({ args }) => {
    drag("dragenter", dataOf(mockFile("a.csv")));
    // What is left of an empty folder after the browser has read it.
    const files = dataOf(new File([""], ".DS_Store"));
    drag("drop", files, await screen.findByText("Drop here to upload"));
    await expect(
      await screen.findByText(/^There is no file to upload/),
    ).toBeInTheDocument();
    await expect(screen.queryByRole("dialog")).toBeNull();
    await expect(args.onUpload).not.toHaveBeenCalled();
  },
};

/** Text that is dragged is not for this area. */
export const DraggedText: Story = {
  play: async () => {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData("text/plain", "a");
    drag("dragenter", dataTransfer);
    await expect(findArea()).toBeNull();
  },
};

/** Without files, the area is always there. */
export const NoFiles: Story = {
  args: { files: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Drop files or folders here, or choose files"),
    ).toBeVisible();
    await expect(canvas.queryByRole("table")).toBeNull();
  },
};
