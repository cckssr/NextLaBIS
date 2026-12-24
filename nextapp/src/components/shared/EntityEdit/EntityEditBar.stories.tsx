import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { EntityEditBar } from "./EntityEditBar.client";

const meta = {
  title: "Shared/EntityEditBar",
  component: EntityEditBar,
  args: {
    changeCount: 2,
    errorCount: 0,
    backup: "none",
    error: null,
    saving: false,
    locked: false,
    canCancel: true,
    onDiscard: fn(),
    onSave: fn(),
  },
  argTypes: {
    backup: { control: "inline-radio", options: ["none", "kept", "failed"] },
  },
} satisfies Meta<typeof EntityEditBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Changes: Story = {};

export const NoChanges: Story = {
  args: { changeCount: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Cancel" })).toBeVisible();
  },
};

/** A new entity has no view mode to go back to. */
export const NoChangesOfNewEntity: Story = {
  args: { changeCount: 0, canCancel: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Cancel" })).toBeNull();
  },
};

export const KeptInBrowser: Story = { args: { backup: "kept" } };

/** The browser refuses to store the changes, e.g. in private mode. */
export const NoBackup: Story = { args: { backup: "failed" } };

export const FieldsNeedAttention: Story = { args: { errorCount: 1 } };

/** A message no field can show, in several lines and with long words. */
export const NotSaved: Story = {
  args: {
    error: `Validation script: expiry must be after synthesis.\nBand gap (eV): ${"x".repeat(120)}`,
  },
};

export const Saving: Story = { args: { saving: true } };

/** A found draft waits for a decision of the user. */
export const Locked: Story = { args: { locked: true, changeCount: 0 } };

export const NarrowContainer: Story = {
  args: { backup: "failed" },
  decorators: [
    (Story) => (
      <Box w={320}>
        <Story />
      </Box>
    ),
  ],
};
