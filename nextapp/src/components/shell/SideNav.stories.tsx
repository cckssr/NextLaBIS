import { AppShell } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Navbar } from "./SideNav.client";

/**
 * Navbar is an AppShell.Navbar and needs an AppShell parent. The decorator
 * uses the same navbar configuration as the application shell, expanded.
 */
const meta = {
  title: "Shell/SideNav",
  component: Navbar,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <AppShell padding="md" navbar={{ width: 300, breakpoint: "sm" }}>
        <Story />
      </AppShell>
    ),
  ],
} satisfies Meta<typeof Navbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Below the "sm" breakpoint the navbar spans the full width. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
