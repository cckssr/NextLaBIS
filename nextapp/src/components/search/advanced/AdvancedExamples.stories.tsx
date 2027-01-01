import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { AdvancedExamples } from "./AdvancedExamples.client";

const meta = {
  title: "Search/Advanced/AdvancedExamples",
  component: AdvancedExamples,
  parameters: { layout: "padded" },
} satisfies Meta<typeof AdvancedExamples>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Without a name" }),
    ).toHaveAttribute("href", "/search?kind=object&where=name+is+empty");
  },
};
