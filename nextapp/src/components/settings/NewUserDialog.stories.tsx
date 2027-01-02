import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { NewUserDialog } from "./NewUserDialog.client";

const meta = {
  title: "Settings/NewUserDialog",
  component: NewUserDialog,
  args: {
    opened: true,
    onClose: fn(),
    onSubmit: fn(async (userId: string): Promise<TypeChangeResult> => ({
      ok: true,
      code: userId,
    })),
    onDone: fn(),
  },
} satisfies Meta<typeof NewUserDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    const add = dialog.getByRole("button", { name: "Add user" });
    await userEvent.click(add);
    await expect(await dialog.findByText("Required")).toBeInTheDocument();
    await userEvent.type(dialog.getByLabelText(/^User ID/), " emma.fischer ");
    await userEvent.click(add);
    await expect(args.onDone).toHaveBeenCalledWith("emma.fischer");
  },
};

/** openBIS has no passwords of its own. */
export const Unknown: Story = {
  args: {
    onSubmit: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError:
        "The login service of openBIS does not know this user ID. It has to be added there first, e.g. to LDAP or the password file.",
    })),
  },
  play: async ({ userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^User ID/), "nobody");
    await userEvent.click(dialog.getByRole("button", { name: "Add user" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "login service",
    );
  },
};
