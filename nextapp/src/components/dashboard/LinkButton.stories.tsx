import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { LinkButton } from "./LinkButton.client";

const meta = {
  title: "Dashboard/LinkButton",
  component: LinkButton,
  args: { href: "/dashboard", variant: "default", children: "Dashboard" },
} satisfies Meta<typeof LinkButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** For assistive technology it is a link. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  },
};

export const FullWidth: Story = { args: { fullWidth: true } };
