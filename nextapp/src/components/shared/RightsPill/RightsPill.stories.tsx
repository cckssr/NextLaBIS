import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { RightsPill } from "./RightsPill";

const meta = {
  title: "Shared/RightsPill",
  component: RightsPill,
  argTypes: {
    role: {
      control: "select",
      options: [
        "ADMIN",
        "POWER_USER",
        "USER",
        "OBSERVER",
        "ETL_SERVER",
        "DISABLED",
      ],
    },
  },
} satisfies Meta<typeof RightsPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Admin: Story = { args: { role: "ADMIN" } };
export const PowerUser: Story = { args: { role: "POWER_USER" } };
export const User: Story = { args: { role: "USER" } };
export const Observer: Story = { args: { role: "OBSERVER" } };
/** Technical role of data stores; users normally do not have it. */
export const EtlServer: Story = { args: { role: "ETL_SERVER" } };
/** The user has no access at this level. */
export const Disabled: Story = { args: { role: "DISABLED" } };

/**
 * The one story that proves the global CSS loaded: Mantine's stylesheet, the
 * theme and CSS modules. A story renders without them, so only a computed
 * style catches a broken preview. `.admin` uses var(--mantine-color-red-9),
 * which is #c92a2a.
 */
export const CssCheck: Story = {
  args: { role: "ADMIN" },
  play: async ({ canvas }) => {
    const pill = canvas.getByText("admin").closest(".mantine-Pill-root");
    await expect(pill).not.toBeNull();
    await expect(getComputedStyle(pill as Element).backgroundColor).toBe(
      "rgb(201, 42, 42)",
    );
  },
};
