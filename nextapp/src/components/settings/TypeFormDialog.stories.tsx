import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { getTypeChoicesMock } from "@/lib/masterdata/mockProvider";
import type { TypeChoices } from "@/lib/masterdata/typeSettings";
import { TypeFormDialog } from "./TypeFormDialog.client";

const meta = {
  title: "Settings/TypeFormDialog",
  component: TypeFormDialog,
  args: {
    title: "New property type",
    opened: true,
    onClose: fn(),
    onLoadChoices: fn(async () => getTypeChoicesMock()),
    children: ({ dataTypes }) => `${dataTypes.length} data types`,
  },
} satisfies Meta<typeof TypeFormDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await expect(await screen.findByText(/data types$/)).toBeVisible();
    // The input would be lost.
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

export const Loading: Story = {
  args: { onLoadChoices: fn(() => new Promise<TypeChoices>(() => {})) },
};

export const Failed: Story = {
  args: {
    onLoadChoices: fn(async () => {
      throw new Error("No answer");
    }),
  },
  play: async ({ args, userEvent }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: "Try again" }),
    );
    await expect(
      await screen.findByText("The server could not load the form."),
    ).toBeVisible();
    await expect(args.onLoadChoices).toHaveBeenCalledTimes(2);
  },
};
