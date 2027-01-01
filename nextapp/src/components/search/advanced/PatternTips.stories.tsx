import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PatternTips } from "./PatternTips.client";

const meta = {
  title: "Search/Advanced/PatternTips",
  component: PatternTips,
  parameters: { layout: "padded" },
} satisfies Meta<typeof PatternTips>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
