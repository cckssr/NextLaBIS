import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { mockGroups } from "@/lib/mocks/mockAccess";
import { UserGroups } from "./UserGroups.client";

const meta = {
  title: "Settings/UserGroups",
  component: UserGroups,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    userId: "jane.doe",
    name: "Dr. Doe",
    groups: mockGroups,
    canManage: true,
    onChange: fn(async (code: string): Promise<TypeChangeResult> => ({
      ok: true,
      code,
    })),
  },
} satisfies Meta<typeof UserGroups>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("combobox", { name: "Add Dr. Doe to a group" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "STUDENTS" }),
    );
    await expect(args.onChange).toHaveBeenCalledWith("STUDENTS", {
      add: ["jane.doe"],
    });
  },
};

export const Remove: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Dr. Doe from MAGNETISM" }),
    );
    await expect(args.onChange).toHaveBeenCalledWith("MAGNETISM", {
      remove: ["jane.doe"],
    });
  },
};

/** The rights of the user can depend on the group. */
export const OwnGroup: Story = {
  args: { isCurrentUser: true },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Dr. Doe from MAGNETISM" }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(dialog.getByRole("button", { name: "Leave group" }));
    await expect(args.onChange).toHaveBeenCalled();
  },
};

/** The code leads to the log of the server. */
export const Refused: Story = {
  args: {
    onChange: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError: "The server could not save the change.",
      errorCode: "4f1c20ab",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Dr. Doe from MAGNETISM" }),
    );
    await expect(await canvas.findByText(/4f1c20ab/)).toBeVisible();
  },
};

export const LongCode: Story = {
  args: {
    groups: [{ ...mockGroups[0], code: "MAGNETOMETRY_".repeat(7) }],
  },
};

export const WithoutGroups: Story = { args: { groups: [] } };

export const ReadOnly: Story = {
  args: { canManage: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("combobox")).toBeNull();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** openBIS 20.10 tells only administrators. */
export const Hidden: Story = { args: { groups: null, canManage: false } };
