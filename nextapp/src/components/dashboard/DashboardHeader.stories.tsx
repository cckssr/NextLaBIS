import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DashboardHeader } from "./DashboardHeader.server";

const meta = {
  title: "Dashboard/DashboardHeader",
  component: DashboardHeader,
} satisfies Meta<typeof DashboardHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Below the `md` breakpoint the "Create New Space" button is hidden. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
