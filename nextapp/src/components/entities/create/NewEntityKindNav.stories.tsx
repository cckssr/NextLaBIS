import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { NewEntityKindNav } from "./NewEntityKindNav.client";

const meta = {
  title: "Entities/Create/NewEntityKindNav",
  component: NewEntityKindNav,
  args: { current: "OBJECT" },
} satisfies Meta<typeof NewEntityKindNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The page that opens from *Create* in the header. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Object" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(
      canvas.getByRole("link", { name: "Collection" }),
    ).toHaveAttribute("href", "/create/collection");
  },
};

/** On the page for a new project. */
export const Project: Story = { args: { current: "PROJECT" } };
