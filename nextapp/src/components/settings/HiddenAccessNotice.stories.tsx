import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { HiddenAccessNotice } from "./HiddenAccessNotice.client";

const meta = {
  title: "Settings/HiddenAccessNotice",
  component: HiddenAccessNotice,
  args: { name: "groups" },
} satisfies Meta<typeof HiddenAccessNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
