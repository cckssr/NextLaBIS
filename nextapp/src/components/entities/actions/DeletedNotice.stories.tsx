import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { EntityActionResult } from "@/lib/entities/entityActions";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { entityHref } from "@/lib/utils/entityHref";
import { DeletedNotice } from "./DeletedNotice.client";

const { kind, permId, code } = objectDetailMock;

const meta = {
  title: "Entities/Actions/DeletedNotice",
  component: DeletedNotice,
  args: {
    code,
    href: entityHref(kind, permId),
    onUndo: fn(async (): Promise<EntityActionResult> => ({ ok: true })),
    onOpen: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 380 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DeletedNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** After the undo, the page of the entity is one click away. */
export const Restored: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(args.onUndo).toHaveBeenCalledOnce();
    await expect(await canvas.findByText(`${code} restored`)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      args.href,
    );
  },
};

/** Files have no page to open. */
export const RestoredFile: Story = {
  args: { code: "pl_595nm.csv", href: undefined },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(
      await canvas.findByText("pl_595nm.csv restored"),
    ).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

export const Restoring: Story = {
  args: {
    onUndo: fn((): Promise<EntityActionResult> => new Promise(() => {})),
  },
  play: async ({ canvas, userEvent }) => {
    const undo = canvas.getByRole("button", { name: "Undo" });
    await userEvent.click(undo);
    await expect(undo).toBeDisabled();
  },
};

/** The user can try again. */
export const Refused: Story = {
  args: {
    onUndo: fn(async (): Promise<EntityActionResult> => ({
      ok: false,
      error: "This no longer exists in openBIS, or you may not see it.",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    const undo = canvas.getByRole("button", { name: "Undo" });
    await userEvent.click(undo);
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "This no longer exists in openBIS",
    );
    await expect(undo).toBeEnabled();
  },
};

/** A long code wraps, and the button stays whole. */
export const LongText: Story = {
  args: { code: "VERY_LONG_OBJECT_CODE_OF_A_QUANTUM_DOT_SAMPLE_WITH_SHELL" },
};
