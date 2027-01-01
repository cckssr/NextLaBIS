import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { NewEntityKindNav } from "./NewEntityKindNav.client";

const meta = {
  title: "Entities/Create/NewEntityKindNav",
  component: NewEntityKindNav,
  args: { current: "OBJECT", canCreateSpace: true },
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
    await expect(canvas.getByRole("link", { name: "Space" })).toHaveAttribute(
      "href",
      "/create/space",
    );
  },
};

/** Without the right to create spaces. */
export const WithoutSpaces: Story = {
  args: { canCreateSpace: false },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(3);
    await expect(canvas.queryByRole("link", { name: "Space" })).toBeNull();
  },
};

/** On a phone, four kinds can take two lines. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** On the page for a new project. */
export const Project: Story = { args: { current: "PROJECT" } };
