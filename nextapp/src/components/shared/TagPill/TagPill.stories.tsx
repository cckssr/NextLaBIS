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

/** Leads to everything with this tag; only the pointer marks the link. */
export const Linked: Story = {
  args: { href: "/search?kind=object&tag=Research" },
  play: async ({ args, canvas }) => {
    const link = canvas.getByRole("link", { name: "Research" });
    await expect(link).toHaveAttribute("href", args.href);
    await expect(link).toHaveStyle({ textDecorationLine: "none" });
    await expect(canvas.getByText("Research")).toHaveStyle({
      cursor: "pointer",
    });
  },
};

export const LongLabel: Story = {
  args: { label: "very-long-tag-name-for-overflow-testing" },
};
