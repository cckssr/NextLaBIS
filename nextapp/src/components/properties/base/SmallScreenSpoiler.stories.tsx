import { Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { SmallScreenSpoiler } from "./SmallScreenSpoiler.client";

const lines = (count: number) =>
  Array.from({ length: count }, (_, index) => `Line ${index + 1}`).join("\n");

const meta = {
  title: "Properties/Building blocks/SmallScreenSpoiler",
  component: SmallScreenSpoiler,
  args: {
    label: "Description",
    children: (
      <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
        {lines(20)}
      </Text>
    ),
  },
} satisfies Meta<typeof SmallScreenSpoiler>;

export default meta;
type Story = StoryObj<typeof meta>;

const mobile = { viewport: { value: "mobile1", isRotated: false } };

/** Enough room: the whole value, without a button. */
export const LargeScreen: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** A long value is cut off until the user asks for the rest. */
export const SmallScreen: Story = {
  globals: mobile,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Show more" }),
    );
    await expect(
      await canvas.findByRole("button", { name: "Show less" }),
    ).toBeVisible();
  },
};

/** A short value needs no button on small screens either. */
export const SmallScreenShortValue: Story = {
  globals: mobile,
  args: { children: <Text size="sm">{lines(1)}</Text> },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
