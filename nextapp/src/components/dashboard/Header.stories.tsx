import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Header } from "./Header.server";

const meta = {
  title: "Dashboard/Header",
  component: Header,
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Below the `md` breakpoint the "Create New Space" button is hidden. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
