import type { Meta, StoryObj } from "@storybook/nextjs-vite";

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
