import { Table } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { xrayDiffractionType } from "@/lib/mocks/objectTypes/xrayDiffraction";
import { TypeFieldRow } from "./TypeFieldRow.client";

const [assignment] = xrayDiffractionType.assignments;
const { label } = assignment.propertyType;

/** Part of [Settings/TypeFieldEditor](?path=/docs/settings-typefieldeditor--docs). */
const meta = {
  title: "Settings/TypeFieldRow",
  component: TypeFieldRow,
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
    field: { assignment, isRemoved: false },
    isNew: false,
    canLimitValues: true,
    isDragged: false,
    targets: [{ id: "a", name: "Measurement" }],
    onPatternLeave: fn(),
    onChange: fn(),
    onStep: fn(),
    onMoveTo: fn(),
    onRemove: fn(),
    onRestore: fn(),
  },
} satisfies Meta<typeof TypeFieldRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: `${label} is unique` }),
    );
    await expect(args.onChange).toHaveBeenCalledWith({ unique: true });
    canvas.getByRole("button", { name: `Move ${label}` }).focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onStep).toHaveBeenCalledWith(-1);
  },
};

export const New: Story = { args: { isNew: true } };

export const Removed: Story = {
  args: { field: { assignment, isRemoved: true } },
};

export const Internal: Story = {
  args: {
    field: {
      assignment: { ...assignment, managedInternally: true },
      isRemoved: false,
    },
  },
};

/** Nobody could fill in what a script sets, so it cannot be mandatory. */
export const SetByScript: Story = {
  args: {
    field: {
      assignment: {
        ...assignment,
        plugin: { name: "sum-of-parts", type: "DYNAMIC_PROPERTY" },
      },
      isRemoved: false,
    },
  },
};

/** openBIS accepts it, but then nobody can create an object in a form. */
export const Warning: Story = {
  args: {
    field: {
      assignment: { ...assignment, mandatory: true, showInEditView: false },
      isRemoved: false,
    },
    warning:
      "Mandatory, but not in the edit form: only an import can create entities of this type",
  },
};

/** openBIS checks patterns only for data types that are one plain text. */
export const WithoutPattern: Story = {
  args: {
    field: {
      assignment: {
        ...assignment,
        pattern: undefined,
        patternType: "NONE",
        propertyType: { code: "DONE", label: "Done", dataType: "BOOLEAN" },
      },
      isRemoved: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Allowed values of Done" }),
    ).toBeDisabled();
  },
};

export const ErrorState: Story = {
  name: "Error",
  args: {
    field: {
      assignment: { ...assignment, patternType: "PATTERN", pattern: "" },
      isRemoved: false,
    },
    error: "openBIS can change “Unique” only while no value is entered",
    patternError: "Enter a value",
  },
};
