import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { ServerAccess } from "@/lib/access/model";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { UserPage } from "./UserPage.client";

const access: ServerAccess = {
  users: mockUsers,
  groups: mockGroups,
  roles: mockRoles,
  canManage: true,
  places: ["/SPACE_ONE"],
  currentUserId: "maria.garcia",
  losesRoles: false,
};

const userOf = (id: string) => mockUsers.find(({ userId }) => userId === id)!;

const succeed = async (userId: string): Promise<TypeChangeResult> => ({
  ok: true,
  code: userId,
});

const meta = {
  title: "Settings/UserPage",
  component: UserPage,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    user: userOf("jane.doe"),
    access,
    onActivate: fn(succeed),
    onDelete: fn(succeed),
    onChangeGroup: fn(succeed),
  },
} satisfies Meta<typeof UserPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Own roles, and those of a group, which change only there. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Roles (1)")).toBeVisible();
    await expect(canvas.getByText("Roles of the groups (1)")).toBeVisible();
  },
};

export const Deactivate: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Deactivate" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Deactivate" }));
    await expect(args.onActivate).toHaveBeenCalledWith("jane.doe", false);
  },
};

/** openBIS 20.10 removes the roles along the way. */
export const DeactivateWithLoss: Story = {
  args: { access: { ...access, losesRoles: true } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Deactivate" }));
    await expect(
      await screen.findByText(/also removes all roles/),
    ).toBeInTheDocument();
  },
};

export const InactiveWithoutRoles: Story = {
  args: { user: userOf("david.brown") },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Inactive")).toBeVisible();
    await expect(canvas.getByText(/cannot sign in/)).toBeVisible();
  },
};

/** openBIS does not let administrators deactivate themselves. */
export const OwnAccount: Story = {
  args: { user: userOf("maria.garcia") },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Deactivate" }),
    ).toBeNull();
  },
};

export const WithoutRights: Story = {
  args: {
    access: { ...access, groups: null, roles: null, canManage: false },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(/only to administrators/)).toHaveLength(2);
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
