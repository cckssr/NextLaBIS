import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups, mockRoles, mockUsers } from "@/lib/mocks/mockAccess";
import { GroupPage } from "./GroupPage.client";

const succeed = async (code: string): Promise<TypeChangeResult> => ({
  ok: true,
  code,
});

const meta = {
  title: "Settings/GroupPage",
  component: GroupPage,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    group: mockGroups[0],
    access: {
      users: mockUsers,
      groups: mockGroups,
      roles: mockRoles,
      canManage: true,
      places: ["/SPACE_ONE"],
      currentUserId: "maria.garcia",
      losesRoles: false,
    },
    onChange: fn(succeed),
    onDelete: fn(succeed),
  },
} satisfies Meta<typeof GroupPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("combobox", { name: "User ID of a new member" }),
      "bob.smith{Enter}",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Add member" }));
    await expect(args.onChange).toHaveBeenCalledWith("MAGNETISM", {
      add: ["bob.smith"],
    });
  },
};

export const RemoveMember: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Remove Prof. Davis from MAGNETISM",
      }),
    );
    await expect(args.onChange).toHaveBeenCalledWith("MAGNETISM", {
      remove: ["sophia.davis"],
    });
  },
};

export const MemberAlready: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("combobox", { name: "User ID of a new member" }),
      "jane.doe",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Add member" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "jane.doe is a member already",
    );
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const Empty: Story = {
  args: { group: { code: "OPTICS", members: [] } },
};

export const ReadOnly: Story = {
  args: { access: { ...meta.args.access, canManage: false } },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /^(Add|Remove|Actions)/ }),
    ).toBeNull();
  },
};
