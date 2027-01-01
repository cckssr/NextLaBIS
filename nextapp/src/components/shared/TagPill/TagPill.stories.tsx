import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { expect } from "storybook/test";

import { TagPill } from "./TagPill";

const meta = {
  title: "Shared/TagPill",
  component: TagPill,
  args: { label: "Research" },
} satisfies Meta<typeof TagPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Leads to everything with this tag. */
export const Linked: Story = {
  args: { href: "/search?kind=object&tag=Research" },
  play: async ({ args, canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Research" }),
    ).toHaveAttribute("href", args.href);
  },
};

export const LongLabel: Story = {
  args: { label: "very-long-tag-name-for-overflow-testing" },
};
