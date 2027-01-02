import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, within } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { GroupDialog } from "./GroupDialog.client";

const meta = {
  title: "Settings/GroupDialog",
  component: GroupDialog,
  args: {
    opened: true,
    onClose: fn(),
    onSubmit: fn(
      async ({ code }: { code: string }): Promise<TypeChangeResult> => ({
        ok: true,
        code,
      }),
    ),
    onDone: fn(),
  },
} satisfies Meta<typeof GroupDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^Code/), "optics lab");
    await userEvent.tab();
    await expect(
      await dialog.findByText("Only letters, digits, and _ - ."),
    ).toBeInTheDocument();
    await userEvent.clear(dialog.getByLabelText(/^Code/));
    await userEvent.type(dialog.getByLabelText(/^Code/), "optics_lab");
    await userEvent.click(dialog.getByRole("button", { name: "Create group" }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      code: "OPTICS_LAB",
      description: "",
    });
  },
};

export const Edit: Story = {
  args: { stored: { code: "MAGNETISM", description: "Group of Prof. Doe" } },
  play: async ({ args, userEvent }) => {
    const dialog = within(await screen.findByRole("dialog"));
    const save = dialog.getByRole("button", { name: "Save" });
    await expect(save).toBeDisabled();
    await userEvent.type(dialog.getByLabelText("Description"), ", building 2");
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenCalledWith({
      code: "MAGNETISM",
      description: "Group of Prof. Doe, building 2",
    });
  },
};
