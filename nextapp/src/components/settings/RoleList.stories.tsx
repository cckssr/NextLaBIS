import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { RoleList } from "./RoleList.client";

const meta = {
  title: "Settings/RoleList",
  component: RoleList,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    roles: mockRoles,
    users: mockUsers,
    groups: mockGroups,
    places: ["/SPACE_ONE", "/SPACE_ONE/QD_CHAR_2024"],
    canManage: true,
    currentUserId: "maria.garcia",
  },
} satisfies Meta<typeof RoleList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("6 roles")).toBeVisible();
  },
};

/** Who is an administrator, and of what. */
export const Filtered: Story = {
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { query: { q: "administrator" } },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 roles")).toBeVisible();
  },
};

/** openBIS 20.10 shows roles only to administrators. */
export const WithoutRights: Story = {
  args: { roles: null, groups: null, canManage: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/only to administrators/)).toBeVisible();
  },
};
