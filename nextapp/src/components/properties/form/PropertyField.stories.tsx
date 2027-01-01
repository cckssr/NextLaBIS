import { Stack } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  objectDetailAssignments,
  objectDetailInvalidMock,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import {
  propertyFieldKey,
  toFormState,
} from "@/lib/properties/form/formValues";
import { PROPERTY_LOCK_TEXT } from "@/lib/properties/form/propertyAccess";
import { tensileTestType } from "@/lib/mocks/objectTypes/tensileTest";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import {
  PropertyField,
  type PropertyFieldComponentProps,
} from "./PropertyField.client";

/** Props of one property of the mock object, as the form passes them. */
function propsOf(
  code: string,
  properties: RawPropertyValues = objectDetailMock.properties,
  assignments: PropertyAssignment[] = objectDetailAssignments,
) {
  const assignment = assignments.find((a) => a.propertyType.code === code);
  if (!assignment) throw new Error(`No mock assignment ${code}`);
  const state = toFormState(assignments, properties);
  const fieldKey = propertyFieldKey(code);
  return {
    assignment,
    fieldKey,
    id: fieldKey,
    value: state.values[fieldKey] ?? null,
    invalid: state.invalid[fieldKey],
    raw: properties[code],
  };
}

const meta = {
  title: "Properties/Form/PropertyField",
  component: PropertyField,
  args: {
    ...propsOf("QUANTUM_DOT_SAMPLE.SAMPLE_NAME"),
    mode: "edit",
    objects: mockReferenceObjects,
    onChange: fn(),
    onValidationChange: fn(),
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
} satisfies Meta<typeof PropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

function AllDataTypes(args: PropertyFieldComponentProps) {
  return (
    <Stack>
      {objectDetailAssignments.map(({ propertyType: { code } }) => (
        <PropertyField key={code} {...args} {...propsOf(code)} />
      ))}
    </Stack>
  );
}

/** The field for each data type. */
export const EditEveryDataType: Story = { render: AllDataTypes };

/** The same in view mode. */
export const ViewEveryDataType: Story = {
  args: { mode: "view" },
  render: AllDataTypes,
};

/** Changes come back with the key of the property. */
export const ReportsItsKey: Story = {
  args: propsOf("QUANTUM_DOT_SAMPLE.TEM_OPERATOR"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole("textbox"), "!");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "p:QUANTUM_DOT_SAMPLE:TEM_OPERATOR",
      "A. Example!",
    );
  },
};

/**
 * A value openBIS computes is read-only and never marked as required, even
 * when the assignment is mandatory.
 */
export const Computed: Story = {
  args: propsOf(
    "TENSILE_TEST.CROSS_SECTION_MM2",
    tensileTestType.values.QD_ST_TT_001,
    tensileTestType.assignments,
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

/** Every data type says at its lock why the property is not editable. */
export const LockedEveryDataType: Story = {
  render: (args) => (
    <Stack>
      {objectDetailAssignments.map((assignment) => {
        const { code } = assignment.propertyType;
        return (
          <PropertyField
            key={code}
            {...args}
            {...propsOf(code)}
            assignment={{
              ...assignment,
              plugin: { name: "story", type: "MANAGED_PROPERTY" },
            }}
          />
        );
      })}
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByText(`Not editable: ${PROPERTY_LOCK_TEXT.managed}`),
    ).toHaveLength(
      // The lock of a material always names its own reason.
      objectDetailAssignments.filter(
        ({ propertyType }) => propertyType.dataType !== "MATERIAL",
      ).length,
    );
  },
};

/**
 * Lists have a field of their own, see
 * [ListPropertyField](?path=/docs/properties-fields-listpropertyfield--docs).
 */
export const MultiValue: Story = {
  args: propsOf("QUANTUM_DOT_SAMPLE.SHELL_MATERIALS"),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CdSe")).toBeVisible();
    await expect(canvas.getByText("PbS")).toBeVisible();
  },
};

/** An array without entries is unset. */
export const EmptyArray: Story = {
  args: propsOf("QUANTUM_DOT_SAMPLE.DETECTOR_CHANNELS", {
    "QUANTUM_DOT_SAMPLE.DETECTOR_CHANNELS": [],
  }),
};

/** A stored value that does not parse, with the codec's error. */
export const InvalidStoredValue: Story = {
  args: propsOf(
    "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE",
    objectDetailInvalidMock.properties,
  ),
};

/** A form-level or server error. */
export const ErrorState: Story = {
  name: "Error",
  args: { error: "Must be unique." },
};
