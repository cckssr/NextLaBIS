import { Button } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { EntitySubpageHeader } from "./EntitySubpageHeader.client";

const meta = {
  title: "Entities/Page/EntitySubpageHeader",
  component: EntitySubpageHeader,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    title: "History",
    kind: "COLLECTION",
    permId: "20240115093000123-4501",
    code: "QD_BATCH_001",
    name: "CdSe/ZnS core-shell series 2024",
  },
} satisfies Meta<typeof EntitySubpageHeader>;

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

export const WithActions: Story = {
  args: {
    title: "Files",
    actions: <Button variant="default">Upload files</Button>,
  },
};

/** The way back is only an icon. */
export const Mobile: Story = {
  args: WithActions.args,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    const back = canvas.getByRole("link", { name: "Back to collection" });
    await expect(back).toHaveTextContent("");
  },
};

export const LongName: Story = {
  args: { name: "Core-shell_series_".repeat(12) },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
