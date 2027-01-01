import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import {
  getPropertyTypeMock,
  getTypeChoicesMock,
} from "@/lib/masterdata/mockProvider";
import { PropertyTypeActions } from "./PropertyTypeActions.client";

const details = getPropertyTypeMock("QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT")!;
const { code } = details.propertyType;
const done = async () => ({ ok: true as const, code });

const meta = {
  title: "Settings/PropertyTypeActions",
  component: PropertyTypeActions,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    ...details,
    onLoadChoices: async () => getTypeChoicesMock(),
    onChange: fn(done),
    onDelete: fn(done),
  },
} satisfies Meta<typeof PropertyTypeActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Only what changed goes to the server. */
export const Edit: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const label = await screen.findByLabelText(/^Label/);
    await userEvent.clear(label);
    await userEvent.type(label, "Solvent");
    // The mock data has none, which openBIS would not allow.
    const description = screen.getByLabelText(/^Description/);
    await userEvent.clear(description);
    await userEvent.type(description, "In the vial");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect(args.onChange).toHaveBeenCalledWith(code, {
      label: "Solvent",
      description: "In the vial",
    });
  },
};

export const InUse: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Actions for ${code}` }),
    );
    const reason = await screen.findByText("Not possible: used in 1 type");
    await waitFor(() => expect(reason).toBeVisible());
  },
};

export const Delete: Story = {
  args: { usedIn: [] },
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Actions for ${code}` }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Delete" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete for good" }),
    );
    await expect(args.onDelete).toHaveBeenCalledWith(code);
  },
};
