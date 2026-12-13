import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import RightsPill from "./RightsPill";

const meta = {
  title: "Shared/RightsPill",
  component: RightsPill,
  argTypes: {
    role: {
      control: "select",
      options: ["admin", "power_user", "user", "observer"],
    },
  },
} satisfies Meta<typeof RightsPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Admin: Story = { args: { role: "admin" } };
export const PowerUser: Story = { args: { role: "power_user" } };
export const User: Story = { args: { role: "user" } };
export const Observer: Story = { args: { role: "observer" } };

/**
 * The one story that proves the global CSS loaded: Mantine's stylesheet, the
 * theme and CSS modules. A story renders without them, so only a computed
 * style catches a broken preview. `.admin` uses var(--mantine-color-red-6),
 * which is #fa5252.
 */
export const CssCheck: Story = {
  args: { role: "admin" },
  play: async ({ canvas }) => {
    const pill = canvas.getByText("admin").closest(".mantine-Pill-root");
    await expect(pill).not.toBeNull();
    await expect(getComputedStyle(pill as Element).backgroundColor).toBe(
      "rgb(250, 82, 82)",
    );
  },
};
