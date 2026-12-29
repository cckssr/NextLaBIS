import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { SearchField } from "./SearchField.client";

const meta = {
  title: "Search/SearchField",
  component: SearchField,
  parameters: { layout: "padded" },
  args: { text: "", onSearch: fn() },
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** It searches on Enter or with the button, not while typing. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "cdse");
    await expect(args.onSearch).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await expect(args.onSearch).toHaveBeenLastCalledWith("cdse");
  },
};

/** The help has examples. */
export const Help: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "How to search" }),
    );
    const example = await screen.findByRole("link", { name: "cdse quantum" });
    await waitFor(() => expect(example).toBeVisible());
  },
};

export const Loading: Story = { args: { text: "cdse", isLoading: true } };

export const LongText: Story = {
  args: { text: "photoluminescence quantum yield of oleate-capped ".repeat(4) },
};
