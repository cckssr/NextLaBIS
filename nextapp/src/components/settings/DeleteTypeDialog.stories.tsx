import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import { DeleteTypeDialog } from "./DeleteTypeDialog.client";

const meta = {
  title: "Settings/DeleteTypeDialog",
  component: DeleteTypeDialog,
  args: {
    name: "property type",
    code: "WAVELENGTH_NM",
    hint: "No type has it, so no value is lost.",
    opened: true,
    onClose: fn(),
    onDelete: fn(async (): Promise<TypeChangeResult> => ({
      ok: true,
      code: "WAVELENGTH_NM",
    })),
    onDone: fn(),
  },
} satisfies Meta<typeof DeleteTypeDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete for good" }),
    );
    await expect(args.onDone).toHaveBeenCalled();
  },
};

/** Someone has used it since the page was loaded. */
export const InUseByNow: Story = {
  args: {
    onDelete: fn(async () => ({
      ok: false as const,
      formError: "It is in use by now. Load the page again to see where.",
    })),
  },
  play: async ({ args, userEvent }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete for good" }),
    );
    await expect(await screen.findByText(/^It is in use by now/)).toBeVisible();
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};
