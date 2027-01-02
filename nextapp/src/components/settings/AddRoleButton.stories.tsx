import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { AddRoleButton } from "./AddRoleButton.client";

const meta = {
  title: "Settings/AddRoleButton",
  component: AddRoleButton,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    choices: { users: mockUsers, groups: mockGroups },
    places: ["/SPACE_ONE", "/SPACE_ONE/QD_CHAR_2024"],
    withServer: true,
    onAssign: fn(async (): Promise<TypeChangeResult> => ({
      ok: true,
      code: "",
    })),
  },
} satisfies Meta<typeof AddRoleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Users are found by their name, too. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add role" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(
      dialog.getByRole("combobox", { name: /^User ID/ }),
      "dr. wil",
    );
    await userEvent.click(
      await screen.findByRole("option", { name: /alice\.wilson/ }),
    );
    await userEvent.click(
      dialog.getByRole("combobox", { name: /^Applies to/ }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "/SPACE_ONE" }),
    );
    await userEvent.click(dialog.getByRole("combobox", { name: /^Role/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Power user/ }),
    );
    await userEvent.click(dialog.getByRole("button", { name: "Add role" }));
    await expect(args.onAssign).toHaveBeenCalledWith({
      grantee: { kind: "USER", id: "alice.wilson" },
      scope: "/SPACE_ONE",
      role: "POWER_USER",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** On the page of a space, which is chosen already. */
export const ForASpace: Story = {
  args: { withServer: false },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add role" }));
    const dialog = within(await screen.findByRole("dialog"));
    await expect(
      dialog.getByRole("combobox", { name: /^Applies to/ }),
    ).toHaveValue("/SPACE_ONE");
    await userEvent.click(dialog.getByRole("button", { name: "Add role" }));
    await expect(await dialog.findAllByText("Required")).toHaveLength(2);
  },
};

/** Two roles in one place would only confuse. */
export const ReplacesARole: Story = {
  args: { grantee: { kind: "GROUP", id: "MAGNETISM" }, roles: mockRoles },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add role" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(
      dialog.getByRole("combobox", { name: /^Applies to/ }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "/SPACE_ONE" }),
    );
    await expect(
      dialog.getByRole("checkbox", { name: /^Replace the role user/ }),
    ).toBeChecked();
    const role = dialog.getByRole("combobox", { name: /^Role/ });
    await userEvent.click(role);
    await userEvent.click(await screen.findByRole("option", { name: /^User/ }));
    const replace = dialog.getByRole("button", { name: "Replace role" });
    await userEvent.click(replace);
    await expect(
      await dialog.findByText("Assigned there already"),
    ).toBeInTheDocument();
    await userEvent.click(role);
    await userEvent.click(
      await screen.findByRole("option", { name: /^Observer/ }),
    );
    await userEvent.click(replace);
    await expect(args.onAssign).toHaveBeenCalledWith(
      {
        grantee: { kind: "GROUP", id: "MAGNETISM" },
        scope: "/SPACE_ONE",
        role: "OBSERVER",
      },
      "3",
    );
  },
};

/** On the page of a group. */
export const ForAGroup: Story = {
  args: { grantee: { kind: "GROUP", id: "MAGNETISM" } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add role" }));
    const dialog = within(await screen.findByRole("dialog"));
    await expect(
      dialog.getByText("New role for MAGNETISM"),
    ).toBeInTheDocument();
    await expect(
      dialog.queryByRole("combobox", { name: /^User ID/ }),
    ).toBeNull();
  },
};

/** The main action of a page. */
export const Main: Story = { args: { isMain: true } };
