import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { DashboardHeader } from "./DashboardHeader.server";

const meta = {
  title: "Dashboard/DashboardHeader",
  component: DashboardHeader,
  args: { canCreateSpace: true },
} satisfies Meta<typeof DashboardHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** For administrators of a space or of the server. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Create New Space" }),
    ).toHaveAttribute("href", "/create/space");
  },
};

/** All others cannot create spaces, so there is no button. */
export const WithoutRight: Story = {
  args: { canCreateSpace: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

/** On a phone, the button is below the title. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
