import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import type { EntityPlace } from "@/lib/entities/newEntity";
import { qdCharCollections } from "@/lib/mocks/mockCollection";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { toPlace } from "@/lib/mocks/newEntityChecks";
import { MoveDialog } from "./MoveDialog.client";

const { projects } = mockSpaceContents[0];
const places = [...projects, ...qdCharCollections].map(toPlace);

const meta = {
  title: "Entities/Actions/MoveDialog",
  component: MoveDialog,
  parameters: { docs: { story: { inline: false, height: "520px" } } },
  args: {
    entity: objectDetailMock,
    opened: true,
    onClose: fn(),
    loadPlaces: fn(async () => places),
    onMove: fn(async (): Promise<EntityActionResult> => ({ ok: true })),
  },
} satisfies Meta<typeof MoveDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The dialog is outside the canvas. */
const findDialog = async () => within(await screen.findByRole("dialog"));

/** The field, once the places are there. */
async function findPlaceField(dialog: ReturnType<typeof within>) {
  const input = dialog.getByRole("combobox");
  await waitFor(() => expect(input).toBeEnabled());
  return input;
}

/** All places but the current one are offered. */
export const Default: Story = {
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    const input = await findPlaceField(dialog);
    const move = dialog.getByRole("button", { name: "Move" });
    await expect(move).toBeDisabled();
    await userEvent.click(input);
    await expect(await screen.findAllByRole("option")).toHaveLength(
      places.length - 1,
    );
    await userEvent.type(input, `${projects[1].code}{Enter}`);
    await userEvent.click(move);
    await expect(args.onMove).toHaveBeenCalledWith(toPlace(projects[1]));
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const Collection: Story = {
  args: {
    entity: qdCharCollections[0],
    loadPlaces: fn(async () => projects.map(toPlace)),
  },
};

/** A project goes to another space. */
export const Project: Story = {
  args: {
    entity: projects[0],
    loadPlaces: fn(async () =>
      mockSpaceContents.map(({ space }) => toPlace(space)),
    ),
  },
  play: async ({ userEvent }) => {
    const dialog = await findDialog();
    const input = await findPlaceField(dialog);
    await userEvent.type(input, `${mockSpaceContents[1].space.code}{Enter}`);
    await expect(input).toHaveValue(mockSpaceContents[1].space.code);
    await expect(dialog.getByRole("button", { name: "Move" })).toBeEnabled();
  },
};

export const Loading: Story = {
  args: { loadPlaces: fn((): Promise<EntityPlace[]> => new Promise(() => {})) },
};

export const NoOtherPlace: Story = {
  args: { loadPlaces: fn(async () => []) },
};

export const LoadingFailed: Story = {
  args: {
    loadPlaces: fn(async () => {
      throw new Error("HTTP status 502");
    }),
  },
  play: async () => {
    const dialog = await findDialog();
    await expect(
      await dialog.findByText(/could not be loaded/),
    ).toBeInTheDocument();
  },
};

/** The dialog stays open and says why it did not work. */
export const CodeTaken: Story = {
  args: {
    onMove: fn(async (): Promise<EntityActionResult> => ({
      ok: false,
      error: `The code ${objectDetailMock.code} is taken there already.`,
    })),
  },
  play: async ({ userEvent, args }) => {
    const dialog = await findDialog();
    const input = await findPlaceField(dialog);
    await userEvent.type(input, `${projects[1].code}{Enter}`);
    await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    await expect(
      await dialog.findByText(/is taken there already/),
    ).toBeInTheDocument();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};
