import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { HistorySkeleton } from "./HistorySkeleton.server";

const meta = {
  title: "Entities/History/HistorySkeleton",
  component: HistorySkeleton,
} satisfies Meta<typeof HistorySkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
