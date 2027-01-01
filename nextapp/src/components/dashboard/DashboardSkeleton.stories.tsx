import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DashboardSkeleton } from "./DashboardSkeleton.server";

const meta = {
  title: "Dashboard/DashboardSkeleton",
  component: DashboardSkeleton,
} satisfies Meta<typeof DashboardSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
