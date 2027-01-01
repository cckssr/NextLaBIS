import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AdvancedTips } from "./AdvancedTips.client";

const meta = {
  title: "Search/Advanced/AdvancedTips",
  component: AdvancedTips,
  parameters: { layout: "padded" },
} satisfies Meta<typeof AdvancedTips>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
