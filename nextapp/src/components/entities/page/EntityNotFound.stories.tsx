import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { EntityNotFound } from "./EntityNotFound.client";

const meta = {
  title: "Entities/Page/EntityNotFound",
  component: EntityNotFound,
} satisfies Meta<typeof EntityNotFound>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Go to dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  },
};
