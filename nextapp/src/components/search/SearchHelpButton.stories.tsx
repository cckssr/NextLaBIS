import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { SearchHelpButton } from "./SearchHelpButton.client";
import { SearchTips } from "./SearchTips.client";

const meta = {
  title: "Search/SearchHelpButton",
  component: SearchHelpButton,
  args: { label: "How to search", children: <SearchTips /> },
} satisfies Meta<typeof SearchHelpButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "How to search" });
    await userEvent.click(button);
    await waitFor(() =>
      expect(screen.getByText(/in any order and place/)).toBeVisible(),
    );
  },
};
