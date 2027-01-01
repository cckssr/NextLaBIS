import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { xrayDiffractionType } from "@/lib/mocks/objectTypes/xrayDiffraction";
import { TypeFieldTable } from "./TypeFieldTable.client";

const meta = {
  title: "Settings/TypeFieldTable",
  component: TypeFieldTable,
  args: { assignments: xrayDiffractionType.assignments },
} satisfies Meta<typeof TypeFieldTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    const [first] = xrayDiffractionType.assignments;
    await expect(
      canvas.getByRole("link", { name: first.propertyType.label }),
    ).toBeVisible();
    await expect(canvas.getAllByText(/Mandatory/)[0]).toBeVisible();
  },
};

export const WithoutProperties: Story = { args: { assignments: [] } };

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
