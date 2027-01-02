import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { getEntityTypesMock } from "@/lib/masterdata/mockProvider";
import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { getMockTypeGroups } from "@/lib/mocks/mockTypeGroups";
import { TypeGroupList } from "./TypeGroupList.client";

const done = async (code: string): Promise<TypeChangeResult> => ({
  ok: true,
  code,
});

const meta = {
  title: "Settings/TypeGroupList",
  component: TypeGroupList,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    groups: getMockTypeGroups(),
    typeCodes: getEntityTypesMock("OBJECT").map(({ code }) => code),
    canManage: true,
    onCreate: fn(({ code }) => done(code)),
    onChange: fn(done),
    onDelete: fn(done),
  },
} satisfies Meta<typeof TypeGroupList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A group links to the list with its types. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "ELECTRIC_AND_MAGNETIC" }),
    ).toHaveAttribute(
      "href",
      "/settings/object-types?group=ELECTRIC_AND_MAGNETIC",
    );
  },
};

/** The types stay, which the question says. */
export const Delete: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for ELECTRIC_AND_MAGNETIC" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Delete" }),
    );
    const question = await screen.findByText(/Its 2 object types will stay/);
    await waitFor(() => expect(question).toBeVisible());
    await userEvent.click(screen.getByRole("button", { name: /^Delete/ }));
    await expect(args.onDelete).toHaveBeenCalledWith("ELECTRIC_AND_MAGNETIC");
  },
};

/** openBIS looks for codes in upper case only, so it never finds `old group`. */
export const Locked: Story = {
  args: {
    groups: [
      { code: "ELN", typeCodes: ["ENTRY"], lockedBecause: "internal" },
      { code: "old group", typeCodes: ["XRD"], lockedBecause: "lowerCase" },
    ],
  },
};

export const Empty: Story = { args: { groups: [] } };

/** Everyone may read them. */
export const WithoutRights: Story = { args: { canManage: false } };
