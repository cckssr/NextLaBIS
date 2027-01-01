import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { qdCharCollections } from "@/lib/mocks/mockCollection";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { FreezeDialog } from "./FreezeDialog.client";

const { code } = objectDetailMock;

const meta = {
  title: "Entities/Actions/FreezeDialog",
  component: FreezeDialog,
  parameters: { docs: { story: { inline: false, height: "620px" } } },
  args: {
    entity: objectDetailMock,
    opened: true,
    onClose: fn(),
    onFreeze: fn(async (): Promise<EntityActionResult> => ({ ok: true })),
  },
} satisfies Meta<typeof FreezeDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The dialog is outside the canvas. */
const findDialog = async () => within(await screen.findByRole("dialog"));

/** The button waits for the code; then everything selected is sent. */
export const Default: Story = {
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    const freeze = dialog.getByRole("button", { name: "Freeze" });
    await expect(freeze).toBeDisabled();
    // As in the ELN: children can still be derived from a frozen object.
    await expect(dialog.getByLabelText("Children")).not.toBeChecked();
    await expect(dialog.getByLabelText("Parents")).toBeChecked();

    const input = dialog.getByLabelText(`Type the code ${code} to confirm`);
    await userEvent.type(input, "OTHER");
    await expect(freeze).toBeDisabled();
    await userEvent.clear(input);
    await userEvent.type(input, code.toLowerCase());
    await userEvent.click(dialog.getByLabelText("Components"));
    await userEvent.click(freeze);
    await expect(args.onFreeze).toHaveBeenCalledWith([
      "frozenForDatasets",
      "frozenForParents",
    ]);
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

/** On openBIS 7, whoever may freeze the object can also choose only its files. */
export const WithFiles: Story = {
  args: { canFreezeFiles: true },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await expect(
      dialog.getByLabelText("The object and its files"),
    ).toBeChecked();
    await userEvent.click(dialog.getByLabelText("Only its files"));
    // The flags belong to the object itself.
    await expect(dialog.queryByLabelText("Parents")).toBeNull();
    await expect(
      dialog.getByText(/Its properties can still be edited/),
    ).toBeVisible();
    await userEvent.type(dialog.getByLabelText(/^Type the code/), code);
    await userEvent.click(dialog.getByRole("button", { name: "Freeze" }));
    await expect(args.onFreeze).toHaveBeenCalledWith("FILES");
  },
};

/** Without an administrator role, only the files are left, and no choice. */
export const OnlyFiles: Story = {
  args: {
    entity: qdCharCollections[0],
    canFreeze: false,
    canFreezeFiles: true,
  },
  play: async () => {
    const dialog = await findDialog();
    await waitFor(() =>
      expect(dialog.getByText("Freeze files")).toBeVisible(),
    );
    await expect(dialog.queryByRole("radio")).toBeNull();
    await expect(dialog.queryByRole("checkbox")).toBeNull();
  },
};

/** A frozen object can be locked further, but not without a choice. */
export const AlreadyFrozen: Story = {
  args: {
    entity: {
      ...objectDetailMock,
      frozen: true,
      frozenForParents: true,
      frozenForDatasets: true,
    },
  },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await expect(dialog.queryByLabelText("Parents")).toBeNull();
    await userEvent.type(dialog.getByLabelText(/^Type the code/), code);
    const freeze = dialog.getByRole("button", { name: "Freeze" });
    await expect(freeze).toBeDisabled();
    await userEvent.click(dialog.getByLabelText("Children"));
    await userEvent.click(freeze);
    await expect(args.onFreeze).toHaveBeenCalledWith(["frozenForChildren"]);
  },
};

export const Collection: Story = { args: { entity: qdCharCollections[0] } };

export const Space: Story = {
  args: { entity: mockSpaceContents[0].space },
};

/** The dialog stays open and says why it did not work. */
export const Refused: Story = {
  args: {
    onFreeze: fn(async (): Promise<EntityActionResult> => ({
      ok: false,
      error: "You do not have the right to make this change.",
    })),
  },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    await userEvent.type(dialog.getByLabelText(/^Type the code/), code);
    await userEvent.keyboard("{Enter}");
    await expect(await dialog.findByRole("alert", { name: "" })).toBeVisible();
    await expect(
      dialog.getByText("You do not have the right to make this change."),
    ).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.getByRole("button", { name: "Freeze" })).toBeEnabled();
  },
};

/** A long code wraps in a narrow window. */
export const LongText: Story = {
  args: {
    entity: {
      ...objectDetailMock,
      code: "VERY_LONG_OBJECT_CODE_OF_A_QUANTUM_DOT_SAMPLE_FROM_2024_WITH_SHELL",
    },
  },
  globals: { viewport: { value: "mobile1" } },
};
