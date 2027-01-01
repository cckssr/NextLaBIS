import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getMockState, HISTORY_IDS } from "@/lib/mocks/mockHistory";
import { StateRelations } from "./StateRelations.client";

const meta = {
  title: "Entities/History/StateRelations",
  component: StateRelations,
  parameters: { nextjs: { appDirectory: true } },
  args: getMockState("OBJECT", HISTORY_IDS.OBJECT, "2024-01-15T12:00:00Z"),
} satisfies Meta<typeof StateRelations>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The object moved since, has another parent, and new datasets. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const place = canvas.getByText("Located in").nextElementSibling;
    await expect(place).toHaveTextContent(/^QD_CHAR_2024Today: CdSe\/ZnS/);
    const parent = canvas.getByText("Parent").nextElementSibling;
    await expect(parent).toHaveTextContent(/Added since: .*Removed since: /);
    const datasets = canvas.getByText("Datasets").nextElementSibling;
    await expect(datasets).toHaveTextContent(/^noneAdded since: /);
  },
};

export const Unchanged: Story = {
  args: getMockState("OBJECT", HISTORY_IDS.OBJECT, "2026-02-01T00:00:00Z"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/since|Today/)).toBeNull();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
