import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { NotConnected } from "./NotConnected.client";

const meta = {
  title: "Shell/NotConnected",
  component: NotConnected,
} satisfies Meta<typeof NotConnected>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
