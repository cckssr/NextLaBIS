import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import type { LinkedEntity } from "@/lib/history/model";
import { EntityLinks } from "./EntityLinks.client";

const entities: LinkedEntity[] = [
  { kind: "OBJECT", permId: "20240115093045002-5002" },
  { kind: "OBJECT", permId: "20240115093045002-5003" },
];

const meta = {
  title: "Entities/History/EntityLinks",
  component: EntityLinks,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    links: { entities, count: 2 },
    names: {
      "OBJECT:20240115093045002-5002": "QD_B1_002",
      "OBJECT:20240115093045002-5003": "QD_B1_003",
    },
  },
} satisfies Meta<typeof EntityLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "QD_B1_002" }),
    ).toHaveAttribute("href", "/object/20240115093045002-5002");
  },
};

/** What is different today, below what was there at an earlier time. */
export const WithLabel: Story = { args: { label: "Added since" } };

/** Of many, the browser gets only the first. */
export const Many: Story = {
  args: { links: { entities, count: 142 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/, and 140 more$/)).toBeVisible();
  },
};

/** An entity that the user cannot see has no name and no link. */
export const NotVisible: Story = {
  args: { names: {} },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};
