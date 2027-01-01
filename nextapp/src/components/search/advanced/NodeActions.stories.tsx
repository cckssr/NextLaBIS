import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { FIRST_CONDITION } from "@/lib/search/advanced/editQuery";
import { EMPTY_GROUP } from "@/lib/search/advanced/queryTree";
import { NodeActions } from "./NodeActions.client";

const meta = {
  title: "Search/Advanced/NodeActions",
  component: NodeActions,
  args: {
    node: FIRST_CONDITION,
    isFirst: true,
    isLast: false,
    canGroup: true,
    canDuplicate: true,
    onChange: fn(),
    onMove: fn(),
    onDuplicate: fn(),
  },
} satisfies Meta<typeof NodeActions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const choose = async (name: string) => {
      await userEvent.click(
        canvas.getByRole("button", { name: "More for this condition" }),
      );
      await userEvent.click(await screen.findByRole("menuitem", { name }));
    };
    await userEvent.click(
      canvas.getByRole("button", { name: "Switch condition off" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith({
      ...args.node,
      isOff: true,
    });
    await choose("Put into a group");
    await expect(args.onChange).toHaveBeenLastCalledWith({
      ...EMPTY_GROUP,
      combine: "any",
      items: [args.node],
    });
    await choose("Move down");
    await expect(args.onMove).toHaveBeenCalledWith(1);
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove condition" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** The only group, in the deepest place, while the search is full. */
export const Limited: Story = {
  args: {
    node: { ...EMPTY_GROUP, isOff: true },
    isLast: true,
    canGroup: false,
    canDuplicate: false,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "More for this group" }),
    );
    await screen.findByRole("menu");
    await expect(
      canvas.getByRole("button", { name: "Switch group on" }),
    ).toBeInTheDocument();
    for (const name of ["Duplicate", "Move up", "Move down"])
      await expect(screen.getByRole("menuitem", { name })).toBeDisabled();
  },
};
