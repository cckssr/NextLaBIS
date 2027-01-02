import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { NewUsers } from "@/lib/access/model";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { UserList } from "./UserList.client";

const meta = {
  title: "Settings/UserList",
  component: UserList,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    users: mockUsers,
    groups: mockGroups,
    roles: mockRoles,
    canManage: true,
    onCreate: fn(async ({ userIds }: NewUsers): Promise<TypeChangeResult> => ({
      ok: true,
      code: userIds[0],
    })),
  },
} satisfies Meta<typeof UserList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("8 users")).toBeVisible();
    await expect(canvas.getByText("Inactive")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Add users" }),
    ).toBeVisible();
  },
};

/** The text of the filter is in the address. */
export const Filtered: Story = {
  parameters: {
    nextjs: { appDirectory: true, navigation: { query: { q: "inactive" } } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 user")).toBeVisible();
  },
};

/** They cannot sign in; a role of their group would do. */
export const WithoutRole: Story = {
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: { query: { show: "withoutRole" } },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 user")).toBeVisible();
    await expect(canvas.getByRole("link", { name: /Brown/ })).toBeVisible();
  },
};

/** openBIS 20.10 shows groups and roles only to administrators. */
export const WithoutRights: Story = {
  args: { groups: null, roles: null, canManage: false },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("columnheader", { name: "Groups" }),
    ).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: "Add users" }),
    ).toBeNull();
  },
};
