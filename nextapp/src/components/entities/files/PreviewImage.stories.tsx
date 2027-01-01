import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor, within } from "storybook/test";

import { mockImageHref } from "@/lib/mocks/mockUploads";
import { PreviewImage } from "./PreviewImage.client";

const meta = {
  title: "Entities/Files/PreviewImage",
  component: PreviewImage,
  parameters: { docs: { story: { inline: false, height: "480px" } } },
  args: { name: "pl_map.tiff", src: mockImageHref() },
} satisfies Meta<typeof PreviewImage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole("img")).toBeVisible());
  },
};

/** A click shows the image as large as the window. */
export const Enlarged: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Enlarge pl_map.tiff" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "pl_map.tiff" });
    await waitFor(() => expect(within(dialog).getByRole("img")).toBeVisible());
    const { bottom } = within(dialog).getByRole("img").getBoundingClientRect();
    await expect(bottom).toBeLessThanOrEqual(window.innerHeight);
  },
};

/** openBIS cannot show every image, e.g. a damaged one. */
export const NotShown: Story = {
  args: { src: "data:image/png,damaged" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "This file cannot be shown.",
    );
  },
};
