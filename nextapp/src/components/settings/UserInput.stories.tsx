import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { mockUsers } from "@/lib/mocks/mockAccess";
import { UserInput } from "./UserInput.client";

const meta = {
  title: "Settings/UserInput",
  component: UserInput,
  args: { label: "User ID", users: mockUsers, onChange: fn() },
} satisfies Meta<typeof UserInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Users are found by their name, too. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("User ID"), "dr. wil");
    await userEvent.click(
      await screen.findByRole("option", { name: /alice\.wilson.*Wilson/ }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith("alice.wilson");
  },
};

/** openBIS does not show every user to everybody. */
export const UnknownUser: Story = {
  args: { users: [] },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("User ID"), "emma");
    await expect(args.onChange).toHaveBeenLastCalledWith("emma");
  },
};
