import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups, mockRoles } from "@/lib/mocks/mockAccess";
import { RoleTable } from "./RoleTable.client";

const succeed = async (): Promise<TypeChangeResult> => ({
  ok: true,
  code: "99",
});

const meta = {
  title: "Settings/RoleTable",
  component: RoleTable,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    roles: mockRoles,
    canManage: true,
    currentUserId: "maria.garcia",
    groups: mockGroups,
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
    // The new role has an id of its own.
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(args.onAssign).toHaveBeenLastCalledWith(
      {
        grantee: { kind: "GROUP", id: "MAGNETISM" },
        scope: "/SPACE_ONE",
        role: "USER",
      },
      "99",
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

/** The rights of the user can come from a group alone. */
export const RoleOfOwnGroup: Story = {
  args: { currentUserId: "john.doe" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /^Remove MAGNETISM/ }),
    );
    await expect(
      await screen.findByText(/You are in the group MAGNETISM/),
    ).toBeInTheDocument();
    await expect(args.onRemove).not.toHaveBeenCalled();
  },
};

/** Without the role, files could no longer be opened. */
export const RoleOfDataStore: Story = {
  args: {
    roles: [
      {
        id: "7",
        grantee: { kind: "USER", id: "etlserver" },
        granteeName: "etlserver",
        scope: "/",
        role: "ETL_SERVER",
      },
    ],
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Remove/ }));
    await expect(
      await screen.findByText(/no longer serve files/),
    ).toBeInTheDocument();
    await expect(args.onRemove).not.toHaveBeenCalled();
  },
};

/** The role is beside the name, so that nobody removes the wrong one. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("columnheader", { name: "Applies to" }),
    ).toBeNull();
    const role = canvas.getByRole("combobox", { name: /^Role of MAGNETISM/ });
    const remove = canvas.getByRole("button", { name: /^Remove MAGNETISM/ });
    await expect(role.getBoundingClientRect().right).toBeLessThanOrEqual(
      remove.getBoundingClientRect().left,
    );
  },
};

/** A server with a role for every user in every space. */
export const ManyRoles: Story = {
  args: {
    roles: Array.from({ length: 250 }, (_, index) => ({
      ...mockRoles[3],
      id: String(index),
      scope: `/SPACE_${index}`,
    })),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("combobox")).toHaveLength(100);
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
