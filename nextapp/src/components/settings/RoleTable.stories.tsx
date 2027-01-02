import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockRoles } from "@/lib/mocks/mockAccess";
import { RoleTable } from "./RoleTable.client";

const succeed = async (): Promise<TypeChangeResult> => ({
  ok: true,
  code: "",
});

const meta = {
  title: "Settings/RoleTable",
  component: RoleTable,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    roles: mockRoles,
    canManage: true,
    currentUserId: "maria.garcia",
    onAssign: fn(succeed),
    onRemove: fn(succeed),
  },
} satisfies Meta<typeof RoleTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** openBIS cannot change a role, so the new one replaces it. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("combobox", { name: /^Role of MAGNETISM/ }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "Observer" }),
    );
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

/** With these roles for the whole server, nobody could sign in any more. */
export const WholeServer: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("combobox", {
        name: "Role of Dr. Smith for Whole server",
      }),
    );
    await screen.findByRole("option", { name: "Administrator" });
    await expect(screen.queryByRole("option", { name: "User" })).toBeNull();
    await expect(
      screen.queryByRole("option", { name: "Power user" }),
    ).toBeNull();
  },
};

export const Remove: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Remove MAGNETISM from /SPACE_ONE",
      }),
    );
    await expect(args.onRemove).toHaveBeenCalledWith("3");
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(args.onAssign).toHaveBeenCalledWith({
      grantee: { kind: "GROUP", id: "MAGNETISM" },
      scope: "/SPACE_ONE",
      role: "USER",
    });
  },
};

/** Who loses the right to change roles cannot undo it. */
export const OwnRole: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /^Remove Dr\. Garcia/ }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await expect(args.onRemove).not.toHaveBeenCalled();
    await userEvent.click(dialog.getByRole("button", { name: "Remove role" }));
    await expect(args.onRemove).toHaveBeenCalledWith("1");
  },
};

export const Refused: Story = {
  args: {
    onRemove: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError: "You do not have the right to make this change.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /^Remove STUDENTS/ }),
    );
    await expect(
      await canvas.findByText(/^STUDENTS: You do not have the right/),
    ).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: { canManage: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("combobox")).toBeNull();
    await expect(canvas.queryByRole("button", { name: /^Remove/ })).toBeNull();
  },
};

/** On the page of a user or a group. */
export const WithoutGrantee: Story = {
  args: { roles: [mockRoles[2]], hiddenColumn: "grantee" },
};
