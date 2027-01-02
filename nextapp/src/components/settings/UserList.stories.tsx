import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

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
    onCreate: fn(async (userId: string): Promise<TypeChangeResult> => ({
      ok: true,
      code: userId,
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
      canvas.getByRole("button", { name: "Add user" }),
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

/** openBIS 20.10 shows groups and roles only to administrators. */
export const WithoutRights: Story = {
  args: { groups: null, roles: null, canManage: false },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("columnheader", { name: "Groups" }),
    ).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Add user" })).toBeNull();
  },
};
