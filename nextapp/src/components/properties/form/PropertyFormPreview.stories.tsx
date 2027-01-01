import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { quantumDotType } from "@/lib/mocks/objectTypes/quantumDot";
import { PropertyFormPreview } from "./PropertyFormPreview.client";

const meta = {
  title: "Properties/Form/PropertyFormPreview",
  component: PropertyFormPreview,
  args: {
    assignments: quantumDotType.assignments,
    onSearchObjects: fn(async () => []),
  },
} satisfies Meta<typeof PropertyFormPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The fields check their input, but there is nothing to save with. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: /^Particle size/ });
    await userEvent.type(input, "abc");
    await userEvent.tab();
    await expect(input).toBeInvalid();
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
  },
};

export const WithoutProperties: Story = {
  args: { assignments: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("This type has no properties."),
    ).toBeVisible();
  },
};
