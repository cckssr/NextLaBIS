import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { PropertyChangeNote } from "./PropertyChangeNote.client";

const meta = {
  title: "Properties/Form/PropertyChangeNote",
  component: PropertyChangeNote,
  args: {
    label: "Particle size (nm)",
    storedText: "4.2",
    onUseStored: fn(),
  },
} satisfies Meta<typeof PropertyChangeNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Changed: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Reset Particle size (nm)" }),
    );
    await expect(args.onUseStored).toHaveBeenCalledOnce();
  },
};

/** The property had no value before. */
export const WasEmpty: Story = { args: { storedText: null } };

/** Someone else changed the value while it was edited. */
export const Conflict: Story = {
  args: { conflict: true },
  play: async ({ canvas }) => {
    const note = canvas.getByText(/^Changed in openBIS since/);
    await expect(note).toHaveStyle({
      color: getComputedStyle(note).getPropertyValue(
        "--mantine-color-warning-text",
      ),
    });
  },
};

export const ConflictUnset: Story = {
  args: { conflict: true, storedText: null },
};

/** One line is enough to recognize the old value. It never squeezes the button. */
export const LongValue: Story = {
  args: {
    storedText:
      "Influence of the shell growth time on quantum yield. All samples come from the same core batch; only the time at 220 °C differs.",
  },
  decorators: [
    (Story) => (
      <Box w={280}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button");
    const label = canvas.getByText("Reset");
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
  },
};
