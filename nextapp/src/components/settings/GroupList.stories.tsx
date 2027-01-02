import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups, mockRoles } from "@/lib/mocks/mockAccess";
import { GroupList } from "./GroupList.client";

const meta = {
  title: "Settings/GroupList",
  component: GroupList,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    groups: mockGroups,
    roles: mockRoles,
    canManage: true,
    onCreate: fn(async (code: string): Promise<TypeChangeResult> => ({
      ok: true,
      code,
    })),
  },
} satisfies Meta<typeof GroupList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "MAGNETISM" }),
    ).toHaveAttribute("href", "/settings/groups/MAGNETISM");
  },
};

export const Empty: Story = {
  args: { groups: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No groups")).toBeVisible();
  },
};

/** openBIS 20.10 shows groups only to administrators. */
export const WithoutRights: Story = {
  args: { groups: null, roles: null, canManage: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/only to administrators/)).toBeVisible();
  },
};
