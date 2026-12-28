import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { diffText } from "@/lib/history/textDiff";
import { StateValueNote } from "./StateValueNote.client";

const code = "QUANTUM_DOT_SAMPLE.PARTICLE_SIZE_NM";

const meta = {
  title: "Entities/History/StateValueNote",
  component: StateValueNote,
  args: {
    label: "Particle size (nm)",
    difference: { type: "property", code, before: "4", after: "4.2" },
    todayText: "4.2",
    onSelect: fn(),
  },
} satisfies Meta<typeof StateValueNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByText("4.2")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("checkbox", {
        name: "Use this value for Particle size (nm)",
      }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith(true);
  },
};

export const Selected: Story = {
  args: { selected: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeChecked();
  },
};

/** The user cannot edit the entity, or nobody the property. */
export const ReadOnly: Story = {
  args: { onSelect: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("checkbox")).toBeNull();
  },
};

/** The property has no value today. */
export const EmptyToday: Story = { args: { todayText: null } };

/** A long text opens the words that are different. */
export const LongText: Story = {
  args: {
    label: "Preparation notes",
    difference: {
      type: "text",
      code,
      diff: diffText(
        "Hot injection at 280 °C.\nWashed with ethanol.",
        "Hot injection at 300 °C.\nWashed twice with ethanol.",
      ),
    },
    todayText: null,
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByText("300")).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Compare Preparation notes" }),
    );
    await expect(canvas.getByText("300")).toBeVisible();
  },
};

/** The content of a table cannot be compared. */
export const Table: Story = {
  args: {
    difference: { type: "opaque", code, reason: "spreadsheet" },
    todayText: null,
    onSelect: undefined,
  },
};

/** A long value is cut off, never the button. */
export const NarrowContainer: Story = {
  args: { todayText: "A value that is much longer than its column" },
  decorators: [
    (Story) => (
      <Box w={280} data-testid="container">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("container");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};
