import { Group } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen } from "storybook/test";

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

/** The most important rights of the role. */
export const Rights: Story = {
  args: { role: "USER" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText("User"));
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      /Cannot delete\.$/,
    );
  },
};

/** From the most rights to the fewest. */
export const AllRoles: Story = {
  args: { role: "ADMIN" },
  render: () => (
    <Group gap="xs">
      <RightsPill role="ADMIN" />
      <RightsPill role="POWER_USER" />
      <RightsPill role="USER" />
      <RightsPill role="OBSERVER" />
    </Group>
  ),
};

export const AllRolesDark: Story = {
  ...AllRoles,
  globals: { theme: "dark" },
};

/**
 * The one story that proves the global CSS loaded: Mantine's stylesheet, the
 * theme and CSS modules. A story renders without them, so only a computed
 * style catches a broken preview. `.admin` uses the light
 * variant of violet, i.e. violet-1, which is #e5dbff.
 */
export const CssCheck: Story = {
  args: { role: "ADMIN" },
  play: async ({ canvas }) => {
    const pill = canvas
      .getByText("Administrator")
      .closest(".mantine-Pill-root");
    await expect(pill).not.toBeNull();
    await expect(getComputedStyle(pill as Element).backgroundColor).toBe(
      "rgb(229, 219, 255)",
    );
  },
};
