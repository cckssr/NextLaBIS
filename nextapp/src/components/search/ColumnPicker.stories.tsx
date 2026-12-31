import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { getKindPropertiesMock } from "@/lib/search/mockProvider";
import { ColumnPicker } from "./ColumnPicker.client";

const meta = {
  title: "Search/ColumnPicker",
  component: ColumnPicker,
  args: {
    kind: "OBJECT",
    columns: ["QUANTUM_DOT_SAMPLE.CORE_MATERIAL"],
    onLoadProperties: async (kind) => getKindPropertiesMock(kind),
    onChange: fn(),
  },
} satisfies Meta<typeof ColumnPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Columns" }));
    const field = await screen.findByRole("combobox", {
      name: "Properties to show",
    });
    await userEvent.type(field, "quality");
    await userEvent.click(
      await screen.findByRole("option", { name: /quality score/i }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await expect(args.onChange).toHaveBeenCalledWith([
      "QUANTUM_DOT_SAMPLE.CORE_MATERIAL",
      "QUANTUM_DOT_SAMPLE.QUALITY_SCORE",
    ]);
  },
};

export const LoadingFailed: Story = {
  args: { onLoadProperties: async () => Promise.reject(new Error("offline")) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Columns" }));
    await expect(
      await screen.findByText(/Could not be loaded/),
    ).toBeInTheDocument();
  },
};
