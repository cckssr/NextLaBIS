import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { HistoryHeader } from "./HistoryHeader.client";

const meta = {
  title: "Entities/History/HistoryHeader",
  component: HistoryHeader,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    kind: "COLLECTION",
    permId: "20240115093000123-4501",
    code: "QD_BATCH_001",
    name: "CdSe/ZnS core-shell series 2024",
  },
} satisfies Meta<typeof HistoryHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Back to collection" }),
    ).toHaveAttribute("href", "/collection/20240115093000123-4501");
  },
};

export const WithoutName: Story = {
  args: { kind: "PROJECT", code: "QD_CHAR_2024", name: null },
};

export const LongName: Story = {
  args: { name: "Core-shell_series_".repeat(12) },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
