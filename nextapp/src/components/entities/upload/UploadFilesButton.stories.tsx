import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { useEffect } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { UploadEntityFiles } from "@/lib/files/uploadFiles";
import { permId } from "@/lib/mocks/entityBuilders";
import { mockFile } from "@/lib/mocks/mockUploads";
import {
  resetOpenFolders,
  useOpenFolder,
} from "@/components/entities/files/useOpenFolder";
import { UploadFilesButton } from "./UploadFilesButton.client";

const meta = {
  title: "Entities/Upload/UploadFilesButton",
  component: UploadFilesButton,
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "420px" } },
  },
  beforeEach: resetOpenFolders,
  args: {
    owner: { kind: "OBJECT", permId: permId("20260212143005123-3001") },
    files: [{ path: "/spectra/pl_595nm.csv" }],
    onUpload: fn<UploadEntityFiles>(async () => ({ ok: true })),
  },
} satisfies Meta<typeof UploadFilesButton>;

export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story["play"]>>[0];

/** Opens the dialog, which is outside the canvas, and chooses files. */
async function choose({ canvas, userEvent }: PlayContext, ...files: File[]) {
  await userEvent.click(canvas.getByRole("button", { name: "Upload files" }));
  const element = await screen.findByRole("dialog");
  const input = element.querySelector<HTMLInputElement>("input[type=file]")!;
  await userEvent.upload(input, files);
  const dialog = within(element);
  await dialog.findByText(files[0].name);
  return dialog;
}

const uploadButton = (dialog: Awaited<ReturnType<typeof choose>>) =>
  dialog.getByRole("button", { name: "Upload" });

/** Afterwards the page shows the new files. */
export const Default: Story = {
  play: async (context) => {
    const { args, userEvent } = context;
    const dialog = await choose(context, mockFile("a.csv"), mockFile("b.csv"));
    await userEvent.click(uploadButton(dialog));
    await expect(args.onUpload).toHaveBeenCalledWith(
      args.owner,
      [
        expect.objectContaining({ path: "a.csv" }),
        expect.objectContaining({ path: "b.csv" }),
      ],
      expect.anything(),
    );
    await waitFor(() =>
      expect(screen.getByText("2 files uploaded")).toBeVisible(),
    );
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** Nothing is overwritten, and names openBIS refuses are not even sent. */
export const RefusedFiles: Story = {
  args: { files: [{ path: "/a.csv" }] },
  play: async (context) => {
    const dialog = await choose(context, mockFile("a.csv"), mockFile("b*.csv"));
    // The dialog fades in.
    await waitFor(() =>
      expect(dialog.getByText(/with this name already/)).toBeVisible(),
    );
    await expect(dialog.getByText(/does not accept \*/)).toBeVisible();
    await expect(uploadButton(dialog)).toBeDisabled();
  },
};

/** While files are sent, *Cancel* stops the upload instead of closing. */
export const Cancelled: Story = {
  args: {
    onUpload: fn<UploadEntityFiles>(
      (_owner, _items, { signal, onProgress }) =>
        new Promise((resolve) => {
          onProgress?.({ sent: 600, total: 1_200, files: 0 });
          signal?.addEventListener("abort", () =>
            resolve({ ok: false, error: "The upload was cancelled." }),
          );
        }),
    ),
  },
  play: async (context) => {
    const dialog = await choose(context, mockFile("a.csv"));
    await context.userEvent.click(uploadButton(dialog));
    // The dialog may still be fading in.
    await waitFor(() =>
      expect(dialog.getByText("600 bytes of 1.2 kB")).toBeVisible(),
    );
    await context.userEvent.click(
      dialog.getByRole("button", { name: "Cancel" }),
    );
    await expect(
      await dialog.findByText("The upload was cancelled."),
    ).toBeVisible();
    await expect(dialog.getByText("a.csv")).toBeVisible();
  },
};

/** Neither Escape nor a click beside the dialog loses the chosen files. */
export const KeepsChosenFiles: Story = {
  play: async (context) => {
    const dialog = await choose(context, mockFile("a.csv"));
    await context.userEvent.keyboard("{Escape}");
    await expect(dialog.getByText("a.csv")).toBeInTheDocument();
  },
};

/** What has arrived is there; the rest can be sent again. */
export const StoppedHalfway: Story = {
  args: {
    onUpload: fn<UploadEntityFiles>(async (_owner, _items, options) => {
      options.onFileDone?.("a.csv");
      return { ok: false, error: "b.csv could not be uploaded." };
    }),
  },
  play: async (context) => {
    const dialog = await choose(context, mockFile("a.csv"), mockFile("b.csv"));
    await context.userEvent.click(uploadButton(dialog));
    // The dialog fades in.
    await waitFor(() =>
      expect(
        dialog.getByText(/^1 file uploaded, then it stopped/),
      ).toBeVisible(),
    );
    await expect(dialog.queryByText("a.csv")).toBeNull();
    await expect(uploadButton(dialog)).toBeEnabled();
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
  },
};

/** They go into the folder that is open in the list. */
export const IntoTheOpenFolder: Story = {
  render: function WithOpenFolder(args) {
    const [, openFolder] = useOpenFolder(args.owner.permId);
    useEffect(() => openFolder("/spectra"), [openFolder]);
    return <UploadFilesButton {...args} />;
  },
  play: async (context) => {
    const { args, userEvent } = context;
    const dialog = await choose(context, mockFile("pl_595nm.csv"));
    await expect(
      dialog.getByText("Upload files to spectra"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(dialog.getByText(/with this name already/)).toBeVisible(),
    );
    await userEvent.click(
      dialog.getByRole("button", { name: "Remove pl_595nm.csv" }),
    );
    await userEvent.upload(
      screen
        .getByRole("dialog")
        .querySelector<HTMLInputElement>("input[type=file]")!,
      mockFile("b.csv"),
    );
    await dialog.findByText("b.csv");
    await userEvent.click(uploadButton(dialog));
    await expect(args.onUpload).toHaveBeenCalledWith(
      args.owner,
      [expect.objectContaining({ path: "spectra/b.csv" })],
      expect.anything(),
    );
  },
};
