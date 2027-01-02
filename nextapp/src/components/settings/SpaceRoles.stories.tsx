import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getRolesIn } from "@/lib/access/access";
import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { SpaceRoles } from "./SpaceRoles.client";

const meta = {
  title: "Settings/SpaceRoles",
  component: SpaceRoles,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    roles: getRolesIn(mockRoles, "SPACE_ONE"),
    canManage: true,
    choices: { users: mockUsers, groups: mockGroups },
    currentUserId: "jane.doe",
  },
} satisfies Meta<typeof SpaceRoles>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Not everybody with access is in the table. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Show them" }),
    ).toHaveAttribute("href", "/settings/roles?q=whole%20server");
  },
};

export const ReadOnly: Story = { args: { canManage: false } };

export const Empty: Story = { args: { roles: [] } };
