import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { TypeListFilter } from "./TypeListFilter.client";

const meta = {
  title: "Settings/TypeListFilter",
  component: TypeListFilter,
  args: {
    placeholder: "Code or description",
    defaultText: "",
    onTextChange: fn(),
    scope: "all",
    scopes: ["all", "own", "unused"],
    onScopeChange: fn(),
    result: "12 types",
  },
} satisfies Meta<typeof TypeListFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "xrd");
    await expect(args.onTextChange).toHaveBeenLastCalledWith("xrd");
  },
};

/** E.g. if openBIS does not tell which types are internal. */
export const OnlyText: Story = {
  args: { scopes: [], defaultText: "quantum" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("searchbox")).toHaveValue("quantum");
    await expect(canvas.queryByRole("combobox")).toBeNull();
  },
};
