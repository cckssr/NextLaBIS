import { Stack } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  objectDetailAssignments,
  objectDetailInvalidMock,
  objectDetailMock,
} from "../../../lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "../../../lib/mocks/mockObjectReferences";
import {
  propertyFieldKey,
  toFormState,
} from "../../../lib/properties/formValues";
import type { RawPropertyValues } from "../../../lib/properties/model";
import {
  PropertyField,
  type PropertyFieldComponentProps,
} from "./PropertyField.client";

/** Props of one property of the mock object, as the form passes them. */
function propsOf(
  code: string,
  properties: RawPropertyValues = objectDetailMock.properties,
) {
  const assignment = objectDetailAssignments.find(
    (a) => a.propertyType.code === code,
  );
  if (!assignment) throw new Error(`No mock assignment ${code}`);
  const state = toFormState(objectDetailAssignments, properties);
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
  title: "Properties/PropertyField",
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

/** A value openBIS computes is read-only and never marked as required. */
export const Computed: Story = {
  args: {
    ...propsOf("QUANTUM_DOT_SAMPLE.BAND_GAP_EV"),
    assignment: {
      ...propsOf("QUANTUM_DOT_SAMPLE.BAND_GAP_EV").assignment,
      mandatory: true,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

/** Multi-value properties have no field yet: the stored values as text. */
export const MultiValue: Story = {
  args: propsOf("QUANTUM_DOT_SAMPLE.SHELL_MATERIALS"),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("CdSe, PbS")).toBeVisible();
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
