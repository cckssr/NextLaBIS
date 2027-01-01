import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { PatternHint } from "./PatternHint.client";

/** Part of [Settings/TypeFieldRow](?path=/docs/settings-typefieldrow--docs). */
const meta = {
  title: "Settings/PatternHint",
  component: PatternHint,
  args: { label: "Pattern", patternType: "PATTERN", dataType: "VARCHAR" },
  play: async ({ userEvent }) => {
    await userEvent.tab();
    const hint = await screen.findByRole("tooltip");
    await waitFor(() => expect(hint).toBeVisible());
  },
} satisfies Meta<typeof PatternHint>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pattern: Story = {};

/** openBIS turns 5 into 5.0 before it checks the value. */
export const PatternOfDecimals: Story = { args: { dataType: "REAL" } };

export const Ranges: Story = {
  args: { label: "Ranges", patternType: "RANGES", dataType: "REAL" },
};

/** openBIS accepts them, but no date fits. */
export const RangesOfDates: Story = {
  args: { label: "Ranges", patternType: "RANGES", dataType: "DATE" },
};

export const Values: Story = {
  args: { label: "Values", patternType: "VALUES" },
};
