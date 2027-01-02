import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { commonUsers } from "@/lib/mocks/commonUsers";
import { UserMenu } from "./UserMenu.client";

const meta = {
  title: "Shell/Header/UserMenu",
  component: UserMenu,
  args: {
    user: commonUsers.mariaGarcia,
    version: "1.2.3",
    onSignOut: fn(async () => {}),
  },
} satisfies Meta<typeof UserMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Account of Dr. Garcia" }),
    );
    const account = await screen.findByText("Dr. Garcia (maria.garcia)");
    await waitFor(() => expect(account).toBeVisible());
    await expect(screen.getByText("NextLaBIS 1.2.3")).toBeVisible();
    await expect(
      screen.getByRole("menuitem", { name: "Access tokens" }),
    ).toHaveAttribute("href", "/settings/access-tokens");
    await userEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    await expect(args.onSignOut).toHaveBeenCalledOnce();
  },
};

/** Many accounts have no name in openBIS. */
export const WithoutName: Story = {
  args: { user: { userId: "admin" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Account of admin" }),
    ).toBeVisible();
  },
};

export const LongName: Story = {
  args: {
    user: {
      userId: "maximiliane.von.hohenberg",
      firstName: "Prof. Dr. Maximiliane Alexandra",
      lastName: "von Hohenberg-Wittenstein",
    },
  },
};

/** The server did not answer: the user stays and can try again. */
export const SignOutFailed: Story = {
  args: {
    onSignOut: fn(async () => {
      throw new Error("no answer");
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Sign out" }),
    );
    // The message fades in.
    const message = await screen.findByText(/You are still signed in/);
    await waitFor(() => expect(message).toBeVisible());
  },
};
