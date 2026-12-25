import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TagPill } from "./TagPill";

const meta = {
  title: "Shared/TagPill",
  component: TagPill,
  args: { label: "Research" },
} satisfies Meta<typeof TagPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongLabel: Story = {
  args: { label: "very-long-tag-name-for-overflow-testing" },
};
