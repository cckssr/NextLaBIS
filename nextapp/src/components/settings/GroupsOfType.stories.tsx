import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { getMockTypeGroups } from "@/lib/mocks/mockTypeGroups";
import { GroupsOfType } from "./GroupsOfType.client";

const meta = {
  title: "Settings/GroupsOfType",
  component: GroupsOfType,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    typeCode: "XRD",
    groups: getMockTypeGroups(),
    canEdit: true,
    onChange: fn(async (code: string): Promise<TypeChangeResult> => ({
      ok: true,
      code,
    })),
  },
} satisfies Meta<typeof GroupsOfType>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A choice is saved at once. */
export const Administrator: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("combobox", { name: "Type groups" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "NOT_SORTED_YET" }),
    );
    await expect(args.onChange).toHaveBeenCalledWith("XRD", {
      added: ["NOT_SORTED_YET"],
      removed: [],
    });
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("XRD", {
      added: [],
      removed: ["NOT_SORTED_YET"],
    });
  },
};

/** The choice goes back to what is stored. */
export const Refused: Story = {
  args: {
    onChange: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      formError: "You do not have the right to make this change.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("combobox", { name: "Type groups" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "NOT_SORTED_YET" }),
    );
    await expect(
      await canvas.findByText(/You do not have the right/),
    ).toBeVisible();
    await expect(canvas.queryByText("NOT_SORTED_YET")).toBeNull();
  },
};

export const InNoGroup: Story = { args: { typeCode: "ENTRY" } };

/** Without rights, each group is a link to its types. */
export const ReadOnly: Story = {
  args: { canEdit: false },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "DIFFRACTION_AND_IMAGING" }),
    ).toBeVisible();
  },
};
