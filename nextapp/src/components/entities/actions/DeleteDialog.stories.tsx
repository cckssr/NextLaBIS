import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { DeletionResult } from "@/lib/entities/entityActions";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { DeleteDialog } from "./DeleteDialog.client";

const project = mockSpaceContents[0].projects[0];

const meta = {
  title: "Entities/Actions/DeleteDialog",
  component: DeleteDialog,
  parameters: { docs: { story: { inline: false, height: "480px" } } },
  args: {
    entity: objectDetailMock,
    contents: ["2 components", "3 datasets"],
    opened: true,
    onClose: fn(),
    onDelete: fn(async (): Promise<DeletionResult> => ({
      ok: true,
      deletionId: "17",
    })),
  },
} satisfies Meta<typeof DeleteDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The dialog is outside the canvas. */
const findDialog = async () => within(await screen.findByRole("dialog"));

/** The dialog says what goes to the trash as well, and needs a reason. */
export const Default: Story = {
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await expect(dialog.getByText("3 datasets")).toBeInTheDocument();
    const confirm = dialog.getByRole("button", { name: "Move to trash" });
    await expect(confirm).toBeDisabled();
    const reason = dialog.getByLabelText(/^Reason/);
    await userEvent.type(reason, "  ");
    await expect(confirm).toBeDisabled();
    await userEvent.type(reason, "Measured twice");
    await userEvent.click(confirm);
    await expect(args.onDelete).toHaveBeenCalledWith("Measured twice");
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const NothingInIt: Story = { args: { contents: [] } };

/** openBIS has no trash for projects and spaces, so the code is typed. */
export const Project: Story = {
  args: { entity: project, contents: [] },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await userEvent.type(
      dialog.getByLabelText(/^Reason/),
      "Created by mistake",
    );
    const confirm = dialog.getByRole("button", { name: "Delete for good" });
    await expect(confirm).toBeDisabled();
    await userEvent.type(
      dialog.getByLabelText(/^Type the code/),
      project.code.toLowerCase(),
    );
    await userEvent.click(confirm);
    await expect(args.onDelete).toHaveBeenCalledWith("Created by mistake");
  },
};

/** The dialog stays open and says why it did not work. */
export const Refused: Story = {
  args: {
    onDelete: fn(async (): Promise<DeletionResult> => ({
      ok: false,
      error: "Not possible, because QD_BATCH_001 is frozen in openBIS.",
    })),
  },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await userEvent.type(dialog.getByLabelText(/^Reason/), "Old{Enter}");
    await expect(
      await dialog.findByText(/because QD_BATCH_001 is frozen/),
    ).toBeInTheDocument();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

/** A long code wraps in a narrow window. */
export const LongText: Story = {
  args: {
    entity: {
      ...project,
      code: "VERY_LONG_PROJECT_CODE_OF_THE_QUANTUM_DOT_GROUP_FROM_2024",
    },
  },
  globals: { viewport: { value: "mobile1" } },
};
