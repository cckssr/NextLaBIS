import { Table } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { TermRow } from "./TermRow.client";

const term = {
  id: "HEXANE",
  code: "HEXANE",
  label: "n-Hexane",
  description: "Nonpolar",
  official: true,
  wasOfficial: true,
  isInternal: false,
  isNew: false,
  isRemoved: false,
};

/** Part of [Settings/TermEditor](?path=/docs/settings-termeditor--docs). */
const meta = {
  title: "Settings/TermRow",
  component: TermRow,
  decorators: [
    (Story) => (
      <Table>
        <Table.Tbody>
          <Story />
        </Table.Tbody>
      </Table>
    ),
  ],
  args: {
    term,
    hasApproval: false,
    errors: {},
    isDragged: false,
    actions: {
      onChange: fn(),
      onPasteRows: fn(() => false),
      onEnter: fn(),
      onStep: fn(),
      onRemove: fn(),
      onRestore: fn(),
    },
  },
} satisfies Meta<typeof TermRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText("Label of HEXANE"), "s{Enter}");
    await expect(args.actions.onChange).toHaveBeenCalledWith(term.id, {
      label: "n-Hexanes",
    });
    await expect(args.actions.onEnter).toHaveBeenCalled();
  },
};

export const New: Story = {
  args: { term: { ...term, id: "new:1", code: "", label: "", isNew: true } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText("Code of the new term"), "a");
    await expect(args.actions.onChange).toHaveBeenCalledWith("new:1", {
      code: "A",
    });
  },
};

/** A user without administration rights has added it. */
export const Unofficial: Story = {
  args: {
    hasApproval: true,
    term: { ...term, official: false, wasOfficial: false },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "HEXANE is official" }),
    );
    await expect(args.actions.onChange).toHaveBeenCalledWith(term.id, {
      official: true,
    });
  },
};

export const Removed: Story = {
  args: { term: { ...term, isRemoved: true } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Undo removal of HEXANE" }),
    );
    await expect(args.actions.onRestore).toHaveBeenCalled();
  },
};

/** openBIS refuses every change of its own terms. */
export const Internal: Story = {
  args: { term: { ...term, isInternal: true } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("n-Hexane")).toBeVisible();
  },
};

export const WithErrors: Story = {
  args: {
    term: { ...term, id: "new:1", isNew: true },
    errors: { code: "This code is taken already" },
  },
};
