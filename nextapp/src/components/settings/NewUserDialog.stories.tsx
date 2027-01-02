import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { NewUsers } from "@/lib/access/model";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { NewUserDialog } from "./NewUserDialog.client";

const meta = {
  title: "Settings/NewUserDialog",
  component: NewUserDialog,
  args: {
    knownIds: ["jane.doe", "john.doe"],
    groupCodes: ["MAGNETISM", "STUDENTS"],
    opened: true,
    onClose: fn(),
    onSubmit: fn(async ({ userIds }: NewUsers): Promise<TypeChangeResult> => ({
      ok: true,
      code: userIds[0],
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
    await userEvent.type(dialog.getByLabelText(/^User IDs/), " emma.fischer ");
    await userEvent.click(add);
    await expect(args.onDone).toHaveBeenCalledWith({
      userIds: ["emma.fischer"],
      groupCode: undefined,
    });
  },
};

/** A pasted list of a course; who is there already only joins the group. */
export const SeveralWithGroup: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(
      dialog.getByLabelText(/^User IDs/),
      "emma.fischer{Enter}jane.doe, max.weber",
    );
    await expect(dialog.getByRole("status")).toHaveTextContent(
      "3 users, 1 in openBIS already",
    );
    await userEvent.click(
      dialog.getByRole("combobox", { name: /^User group/ }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "STUDENTS" }),
    );
    await userEvent.click(dialog.getByRole("button", { name: "Add users" }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      userIds: ["emma.fischer", "jane.doe", "max.weber"],
      groupCode: "STUDENTS",
    });
  },
};

/** On the page of a group. */
export const ForAGroup: Story = {
  args: { groupCode: "STUDENTS" },
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await expect(
      dialog.queryByRole("combobox", { name: /^User group/ }),
    ).toBeNull();
    await userEvent.type(dialog.getByLabelText(/^User IDs/), "jane.doe");
    await userEvent.click(dialog.getByRole("button", { name: "Add user" }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      userIds: ["jane.doe"],
      groupCode: "STUDENTS",
    });
  },
};

/** Without a group, there is nothing to do. */
export const KnownAlready: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^User IDs/), "jane.doe");
    await userEvent.click(dialog.getByRole("button", { name: "Add user" }));
    await expect(
      await dialog.findByText("In openBIS already"),
    ).toBeInTheDocument();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

/** openBIS has no passwords of its own. */
export const Unknown: Story = {
  args: {
    onSubmit: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError:
        "The login service of openBIS does not know nobody. Add them there first, e.g. to LDAP or the password file.",
    })),
  },
  play: async ({ userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^User IDs/), "nobody");
    await userEvent.click(dialog.getByRole("button", { name: "Add user" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "login service",
    );
  },
};
