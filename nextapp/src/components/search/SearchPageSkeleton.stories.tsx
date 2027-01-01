import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SearchPageSkeleton } from "./SearchPageSkeleton.server";

const meta = {
  title: "Search/SearchPageSkeleton",
  component: SearchPageSkeleton,
  parameters: { layout: "padded" },
} satisfies Meta<typeof SearchPageSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
