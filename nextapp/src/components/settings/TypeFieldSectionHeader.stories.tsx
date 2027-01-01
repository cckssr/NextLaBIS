import { Button, Table } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { UNTITLED } from "@/lib/masterdata/fieldEditor";
import { xrayDiffractionType } from "@/lib/mocks/objectTypes/xrayDiffraction";
import { TypeFieldSectionHeader } from "./TypeFieldSectionHeader.client";

/** Part of [Settings/TypeFieldEditor](?path=/docs/settings-typefieldeditor--docs). */
const meta = {
  title: "Settings/TypeFieldSectionHeader",
  component: TypeFieldSectionHeader,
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
    section: { id: "a", title: "Measurement", fields: [] },
    name: "Measurement",
    error: null,
    columnCount: 7,
    onRename: fn(),
    onStep: fn(),
    onDissolve: fn(),
    children: (
      <Button size="compact-sm" variant="default">
        Add property
      </Button>
    ),
  },
} satisfies Meta<typeof TypeFieldSectionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText("Name of the section"), "s");
    await expect(args.onRename).toHaveBeenCalledWith("Measurements");
  },
};

export const WithoutName: Story = {
  args: { section: { id: UNTITLED, title: "", fields: [] } },
};

/** In the type for files, sections cannot change. */
export const ReadOnly: Story = {
  args: { isReadOnly: true, children: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** openBIS refuses to rename a section with one of its own properties. */
export const Internal: Story = {
  args: {
    section: {
      id: "a",
      title: "General",
      fields: [
        {
          assignment: {
            ...xrayDiffractionType.assignments[0],
            managedInternally: true,
          },
          isRemoved: false,
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByLabelText("Name of the section")).toBeNull();
  },
};

export const ErrorState: Story = {
  name: "Error",
  args: { error: "Another section has this name" },
};
