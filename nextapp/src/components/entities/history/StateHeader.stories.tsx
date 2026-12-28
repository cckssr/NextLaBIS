import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getMockState, HISTORY_IDS } from "@/lib/mocks/mockHistory";
import { StateHeader } from "./StateHeader.client";

const meta = {
  title: "Entities/History/StateHeader",
  component: StateHeader,
  parameters: { nextjs: { appDirectory: true } },
  args: getMockState("OBJECT", HISTORY_IDS.OBJECT, "2024-01-17T14:30:00Z"),
} satisfies Meta<typeof StateHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The buttons lead from item to item of the history. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "State on Jan 17, 2024, 3:30 PM" }),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Newer" })).toHaveAttribute(
      "href",
      `/object/${HISTORY_IDS.OBJECT}/history/${Date.parse("2024-01-18T13:40:00Z")}`,
    );
    await expect(
      canvas.getByRole("link", { name: "Back to history" }),
    ).toHaveAttribute("href", `/object/${HISTORY_IDS.OBJECT}/history`);
  },
};

/** Nothing is older than the registration. */
export const Oldest: Story = {
  args: { olderTime: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Older" })).toBeDisabled();
  },
};

/** The state is still the current one. */
export const Newest: Story = {
  args: { newerTime: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Newer" })).toBeDisabled();
  },
};

export const LongName: Story = {
  args: {
    name: "CdSe/ZnS core-shell quantum dots for the long-term stability study",
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
