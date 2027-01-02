import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { mockTrash } from "@/lib/mocks/mockTrash";
import type { EntityActionResult } from "@/lib/entities/entityActions";
import type { FinalDeletionResult } from "@/lib/trash/trash";
import { TrashList } from "./TrashList.client";

const withQuery = (query: Record<string, string>) => ({
  nextjs: { appDirectory: true, navigation: { query } },
});

const meta = {
  title: "Settings/TrashList",
  component: TrashList,
  parameters: withQuery({}),
  args: {
    entries: mockTrash,
    onRestore: fn(async (): Promise<EntityActionResult> => ({ ok: true })),
    onDelete: fn(async (): Promise<FinalDeletionResult> => ({ ok: true })),
  },
} satisfies Meta<typeof TrashList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing is selected, so there is nothing to do yet. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("4 entries")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Restore" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Delete for good" }),
    ).toBeDisabled();
  },
};

export const Restore: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select XRD_OLD" }),
    );
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select PRIMER_7" }),
    );
    await expect(canvas.getByText("2 of 4 selected")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Restore" }));
    await expect(args.onRestore).toHaveBeenCalledWith("42", "17");
    await expect(
      canvas.getByRole("checkbox", { name: "Select XRD_OLD" }),
    ).not.toBeChecked();
    // The way to what is back.
    await expect(
      await screen.findByRole("link", { name: "PRIMER_7" }),
    ).toHaveAttribute("href", "/object/20251201100000000-77");
  },
};

/** The collection of an object is in the trash as well. */
export const RestoreRefused: Story = {
  args: {
    onRestore: fn(async (): Promise<EntityActionResult> => ({
      ok: false,
      error:
        "It belongs to something else in the trash. Restore both together.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: /^Select QD_21/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Restore" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Restore both together",
    );
  },
};

/** *Select all* takes only what the filter shows. */
export const Filtered: Story = {
  parameters: withQuery({ space: "NANOLAB" }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all" }));
    await expect(canvas.getByText("2 of 2 selected")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete for good" }),
    );
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(dialog).toHaveTextContent(
      "XRD_OLD, with 12 objects, 1 dataset",
    );
  },
};

/** The user may restore an entry, but is no administrator of its space. */
export const PartlyAdministrator: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Select PRIMER_7" }),
    );
    await expect(canvas.getByRole("button", { name: "Restore" })).toBeEnabled();
    await expect(
      canvas.getByRole("button", { name: "Delete for good" }),
    ).toBeDisabled();
  },
};

/** Other users can only restore what they have deleted themselves. */
export const NoAdministrator: Story = {
  args: {
    entries: mockTrash.map((entry) => ({ ...entry, canDeleteForGood: false })),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Delete for good" }),
    ).toBeNull();
  },
};

export const Empty: Story = {
  args: { entries: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("The trash is empty")).toBeVisible();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
