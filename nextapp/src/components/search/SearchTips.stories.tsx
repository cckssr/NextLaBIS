import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SearchTips } from "./SearchTips.client";

const meta = {
  title: "Search/SearchTips",
  component: SearchTips,
  parameters: { layout: "padded" },
} satisfies Meta<typeof SearchTips>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TooShort: Story = { args: { isTooShort: true } };
