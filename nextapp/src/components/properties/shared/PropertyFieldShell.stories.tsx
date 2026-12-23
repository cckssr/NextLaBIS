import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box, SimpleGrid, TextInput } from "@mantine/core";
import { expect, screen } from "storybook/test";

import { mockPropertyTypes } from "../../../lib/mocks/mockPropertyTypes";
import {
  clipboardWriteText,
  stubClipboard,
} from "../../../lib/mocks/clipboardStub";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import {
  PropertyFieldShell,
  type PropertyFieldShellProps,
} from "./PropertyFieldShell";
import { propertyInputProps } from "./propertyFieldIds";

const emission = mockPropertyTypes.EMISSION_WAVELENGTH_NM;

type ShellStoryArgs = PropertyFieldShellProps & { hint?: string };

/**
 * The shell is only a frame; real fields put their own input inside. These
 * stories use a Mantine `TextInput` as a stand-in, wired the way every field
 * wires its input.
 */
function ShellWithInput({ hint, ...args }: ShellStoryArgs) {
  return (
    <PropertyFieldShell {...args}>
      <TextInput
        {...propertyInputProps(args.inputId, {
          hint,
          error: args.error,
          mandatory: args.mandatory,
        })}
        name={args.inputId}
        defaultValue={args.isEmpty ? "" : "595"}
        placeholder="e.g. 595"
      />
    </PropertyFieldShell>
  );
}

const meta = {
  title: "Properties/PropertyFieldShell",
  component: PropertyFieldShell,
  args: {
    hint: undefined,
    inputId: emission.code,
    label: emission.label,
    description: emission.description,
    mode: "edit",
    isEmpty: false,
    viewValue: "595",
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
  render: (args) => <ShellWithInput {...args} />,
  decorators: [
    (Story) => (
      <Box maw={320}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<ShellStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Reading an entity: label above, value as plain text. */
export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("group", { name: emission.label }),
    ).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** Unset value in view mode: a dimmed dash, announced as "Not set". */
export const ViewEmpty: Story = {
  args: { mode: "view", isEmpty: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not set")).toBeInTheDocument();
  },
};

/**
 * Creating an entity, before the first input: label above (never floating
 * inside), example value as placeholder, required marker when mandatory.
 */
export const EditEmpty: Story = {
  args: { isEmpty: true, mandatory: true },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: emission.label });
    await expect(input).toHaveAttribute("placeholder", "e.g. 595");
    await userEvent.click(canvas.getByText(emission.label));
    await expect(input).toHaveFocus();
  },
};

export const EditFilled: Story = {};

/** The asterisk is shown in edit mode only; view mode has no marker. */
export const Mandatory: Story = {
  args: { mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

/** An input helper below the input, e.g. how to type scientific notation. */
export const WithHint: Story = {
  args: { hint: "Use e for powers of ten, e.g. 1.5e-3" },
};

/** The error replaces the hint and is linked to the input. */
export const ErrorState: Story = {
  name: "Error",
  args: {
    hint: "Use e for powers of ten, e.g. 1.5e-3",
    error: "Enter a number",
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription(/Enter a number/);
    await expect(canvas.queryByText(/powers of ten/)).toBeNull();
  },
};

/** A stored value that does not parse is shown as is, with the error. */
export const ErrorInView: Story = {
  args: {
    mode: "view",
    viewValue: "0,87",
    error: 'Stored value "0,87" is not a number',
  },
};

/**
 * Not editable inside an edit form (e.g. a property openBIS manages): text
 * instead of a disabled input, with a lock icon, at input height.
 */
export const ReadOnly: Story = {
  args: {
    inputId: mockPropertyTypes.BATCH_NUMBER.code,
    label: mockPropertyTypes.BATCH_NUMBER.label,
    description: mockPropertyTypes.BATCH_NUMBER.description,
    readOnly: true,
    mandatory: true,
    viewValue: "BATCH_001",
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("Not editable")).toBeInTheDocument();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { ...ReadOnly.args, isEmpty: true },
};

/** The description opens on hover, focus and touch of the info button. */
export const DescriptionTooltip: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(
      canvas.getByRole("button", { name: `About ${emission.label}` }),
    );
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      emission.description ?? "",
    );
  },
};

/** Labels wrap instead of truncating, because users put units in labels. */
export const LongLabel: Story = {
  args: {
    label:
      "Photoluminescence quantum yield relative to Rhodamine 6G in ethanol (0–1)",
    description: mockPropertyTypes.PHOTOLUMINESCENCE_QY.description,
    mandatory: true,
  },
};

/** A long unbroken value wraps in view mode. */
export const LongValueInView: Story = {
  args: {
    mode: "view",
    label: mockPropertyTypes.SAMPLE_NAME.label,
    viewValue:
      "QD_EXTREME_001_with_a_very_long_name_that_has_no_spaces_and_must_wrap_somewhere",
  },
};

/** The smallest width a "narrow" field must support (160 px). */
export const NarrowContainer: Story = {
  args: { mandatory: true, hint: "e.g. 1.5e-3" },
  decorators: [
    (Story) => (
      <Box
        w={PROPERTY_LAYOUT_MIN_WIDTH.narrow}
        style={{ outline: "1px dashed var(--mantine-color-gray-4)" }}
      >
        <Story />
      </Box>
    ),
  ],
};

const gridCodes = [
  "SAMPLE_NAME",
  "BATCH_NUMBER",
  "EMISSION_WAVELENGTH_NM",
  "PHOTOLUMINESCENCE_QY",
  "STORAGE_TEMPERATURE",
  "CARRIER_MOBILITY",
] as const;

/**
 * Several shells in an auto-fill grid (column min width = narrow min width).
 * Switch `mode` to compare: labels and values stay in place. The final grid
 * with spans per data type is built in #221.
 */
export const InGrid: Story = {
  decorators: [
    (Story) => (
      <Box maw={900}>
        <Story />
      </Box>
    ),
  ],
  render: (args) => (
    <SimpleGrid minColWidth={PROPERTY_LAYOUT_MIN_WIDTH.narrow} spacing="lg">
      {gridCodes.map((code, index) => {
        const type = mockPropertyTypes[code];
        return (
          <ShellWithInput
            key={type.code}
            inputId={type.code}
            label={type.label}
            description={"description" in type ? type.description : undefined}
            mode={args.mode}
            mandatory={index < 2}
            readOnly={code === "BATCH_NUMBER"}
            isEmpty={code === "CARRIER_MOBILITY"}
            viewValue="595"
          />
        );
      })}
    </SimpleGrid>
  ),
};

/**
 * View mode with `copyText`: a copy button right after the value copies the
 * stored value, not the formatted one (decision 31). It shows on hover and
 * keyboard focus, and always on touch devices.
 */
export const CopyInView: Story = {
  args: { mode: "view", viewValue: "1\u202F588,5", copyText: "1588.5" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Copy ${emission.label}` }),
    );
    await expect(clipboardWriteText).toHaveBeenCalledWith("1588.5");
  },
};

/** An input has no copy button: users select its text themselves. */
export const NoCopyInEdit: Story = {
  args: { copyText: "1588.5" },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: `Copy ${emission.label}` }),
    ).toBeNull();
  },
};

/** Read-only values can be copied like view values. */
export const CopyReadOnly: Story = {
  args: { readOnly: true, copyText: "595" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: `Copy ${emission.label}` }),
    ).toBeInTheDocument();
  },
};

/** Nothing set: no copy button. */
export const NoCopyWhenEmpty: Story = {
  args: { mode: "view", isEmpty: true, copyText: "" },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: `Copy ${emission.label}` }),
    ).toBeNull();
  },
};
