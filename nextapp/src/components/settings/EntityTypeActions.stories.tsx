import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import {
  getEntityTypeMock,
  getTypeChoicesMock,
} from "@/lib/masterdata/mockProvider";
import { EntityTypeActions } from "./EntityTypeActions.client";

const xrd = getEntityTypeMock("OBJECT", "XRD")!;
const done = async () => ({ ok: true as const, code: "XRD" });

const meta = {
  title: "Settings/EntityTypeActions",
  component: EntityTypeActions,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    type: { ...xrd, entityCount: 0 },
    onLoadChoices: async () => getTypeChoicesMock(),
    onChange: fn(done),
    onDelete: fn(done),
  },
} satisfies Meta<typeof EntityTypeActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Only what changed goes to the server. */
export const EditSettings: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for XRD" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Edit settings" }),
    );
    const prefix = await screen.findByLabelText(/^Generated codes start with/);
    await userEvent.clear(prefix);
    await userEvent.type(prefix, "xr");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect(args.onChange).toHaveBeenCalledWith("OBJECT", "XRD", {
      generatedCodePrefix: "XR",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

export const Delete: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for XRD" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Delete" }),
    );
    const hint = await screen.findByText(/The property types stay/);
    await waitFor(() => expect(hint).toBeVisible());
    await userEvent.click(
      screen.getByRole("button", { name: "Delete for good" }),
    );
    await expect(args.onDelete).toHaveBeenCalledWith("OBJECT", "XRD");
  },
};

/** openBIS deletes only types without entities. */
export const InUse: Story = {
  args: { type: { ...xrd, entityCount: 12 } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for XRD" }),
    );
    const reason = await screen.findByText(
      "Not possible: 12 objects of this type",
    );
    await waitFor(() => expect(reason).toBeVisible());
  },
};

/** The ELN does not work without its types. */
export const Internal: Story = {
  args: { type: { ...xrd, entityCount: 0, isInternal: true } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for XRD" }),
    );
    const reason = await screen.findByText(
      "Not possible: it belongs to openBIS",
    );
    await waitFor(() => expect(reason).toBeVisible());
  },
};
