import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, screen, waitFor } from "storybook/test";

import type { ChangeFiles } from "@/lib/files/fileChanges";
import { permId } from "@/lib/mocks/entityBuilders";
import { NewFolderButton } from "./NewFolderButton.client";
import { resetOpenFolders } from "./useOpenFolder";

const meta = {
  title: "Entities/Files/NewFolderButton",
  component: NewFolderButton,
  parameters: {
    nextjs: { appDirectory: true },
    docs: { story: { inline: false, height: "320px" } },
  },
  beforeEach: resetOpenFolders,
  args: {
    owner: { kind: "OBJECT", permId: permId("20260212143005123-3001") },
    files: [{ path: "/spectra/pl_595nm.csv" }],
    onChange: fn<ChangeFiles>(async () => ({ ok: true })),
  },
} satisfies Meta<typeof NewFolderButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The new folder is opened, so the next one goes into it. */
export const Default: Story = {
  args: { folders: ["/images"] },
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole("button", { name: "New folder" });
    await userEvent.click(button);
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Name" }),
      "images{Enter}",
    );
    await waitFor(() =>
      expect(screen.getByText(/with this name already/)).toBeVisible(),
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Name" }),
      "_2026{Enter}",
    );
    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith(args.owner, {
        type: "createFolder",
        path: "/images_2026",
      }),
    );
    await expect(getRouter().refresh).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};
