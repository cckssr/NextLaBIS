import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box, SimpleGrid, TextInput } from "@mantine/core";
import { expect, screen } from "storybook/test";

import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "@/lib/mocks/fieldCases/fieldCase";
import { shellCases, shellGridCases } from "@/lib/mocks/fieldCases/shellCases";
import { clipboardWriteText, stubClipboard } from "@/lib/mocks/clipboardStub";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { realCodec } from "@/lib/properties/codecs/numericCodecs";
import { PROPERTY_LOCK_TEXT } from "@/lib/properties/form/propertyAccess";
import { varcharCodec } from "@/lib/properties/codecs/textCodecs";
import {
  PropertyFieldShell,
  type PropertyFieldShellProps,
} from "./PropertyFieldShell";
import { propertyInputProps } from "./propertyFieldIds";

/**
 * The shell's props for a case. The frame does not format values, so the
 * stored text is shown, whatever the data type.
 */
function shellArgs(fieldCase: PropertyFieldCase) {
  const {
    code,
    label,
    description,
    mandatory,
    readOnly,
    readOnlyReason,
    value,
  } = fieldCaseArgs(fieldCase, varcharCodec);
  return {
    inputId: code,
    label,
    description,
    mandatory,
    readOnly,
    readOnlyReason,
    isEmpty: value === null,
    viewValue: value ?? "",
  };
}

const typical = shellArgs(shellCases.typical);
const formatted = shellArgs(shellCases.formattedNumber);
const invalid = fieldCaseArgs(shellCases.invalid, realCodec);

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
        defaultValue={args.isEmpty ? "" : String(args.viewValue)}
        placeholder="e.g. 595"
      />
    </PropertyFieldShell>
  );
}

const meta = {
  title: "Properties/Building blocks/PropertyFieldShell",
  component: PropertyFieldShell,
  args: {
    hint: undefined,
    ...typical,
    mode: "edit",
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
      canvas.getByRole("group", { name: typical.label }),
    ).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** Unset value in view mode: a dimmed dash, announced as "Not set". */
export const ViewEmpty: Story = {
  args: { ...shellArgs(shellCases.empty), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not set")).toBeInTheDocument();
  },
};

/**
 * Creating an entity, before the first input: label above (never floating
 * inside), example value as placeholder, required marker when mandatory.
 */
export const EditEmpty: Story = {
  args: shellArgs(shellCases.mandatoryMissing),
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
    await expect(input).toHaveAttribute("placeholder", "e.g. 595");
    await userEvent.click(canvas.getByText(args.label));
    await expect(input).toHaveFocus();
  },
};

export const EditFilled: Story = {};

/** The asterisk is shown in edit mode only; view mode has no marker. */
export const Mandatory: Story = {
  args: shellArgs(shellCases.mandatory),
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
    ...shellArgs(shellCases.invalid),
    mode: "view",
    viewValue: invalid.invalidValue,
    error: invalid.error,
  },
};

/**
 * Not editable inside an edit form (e.g. a property openBIS manages): text
 * instead of a disabled input, at input height. The lock icon tells why, on
 * hover, focus, and touch.
 */
export const ReadOnly: Story = {
  args: shellArgs(shellCases.locked),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    const text = `Not editable: ${PROPERTY_LOCK_TEXT.computed}`;
    await userEvent.hover(canvas.getByRole("button", { name: text }));
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(text);
  },
};

export const ReadOnlyEmpty: Story = {
  args: shellArgs(shellCases.lockedEmpty),
};

/** The description opens on hover, focus and touch of the info button. */
export const DescriptionTooltip: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.hover(
      canvas.getByRole("button", { name: `About ${args.label}` }),
    );
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      args.description ?? "",
    );
  },
};

/** Labels wrap instead of truncating, because users put units in labels. */
export const LongLabel: Story = {
  args: shellArgs(shellCases.longLabel),
};

/** A long unbroken value wraps in view mode. */
export const LongValueInView: Story = {
  args: { ...shellArgs(shellCases.longValue), mode: "view" },
};

/** The smallest width a field must support. */
export const NarrowContainer: Story = {
  args: { ...shellArgs(shellCases.mandatory), hint: "e.g. 1.5e-3" },
  decorators: [
    (Story) => (
      <Box
        w={PROPERTY_FIELD_MIN_WIDTH}
        style={{ outline: "1px dashed var(--mantine-color-gray-4)" }}
      >
        <Story />
      </Box>
    ),
  ],
};

/**
 * Several shells in a grid. Switch `mode` to compare: labels and values stay
 * in place. The grid of the property form is in
 * [EntityPropertyForm](?path=/docs/properties-form-entitypropertyform--docs).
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
    <SimpleGrid minColWidth={PROPERTY_FIELD_MIN_WIDTH} spacing="lg">
      {shellGridCases.map((gridCase) => {
        const field = shellArgs(gridCase);
        return (
          <ShellWithInput key={field.inputId} {...field} mode={args.mode} />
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
  args: {
    ...formatted,
    mode: "view",
    viewValue: Number(formatted.viewValue).toLocaleString("de-DE"),
    copyText: formatted.viewValue,
  },
  beforeEach: stubClipboard,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Copy ${args.label}` }),
    );
    await expect(clipboardWriteText).toHaveBeenCalledWith(formatted.viewValue);
  },
};

/** An input has no copy button: users select its text themselves. */
export const NoCopyInEdit: Story = {
  args: { copyText: typical.viewValue },
  play: async ({ args, canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: `Copy ${args.label}` }),
    ).toBeNull();
  },
};

/** Read-only values can be copied like view values. */
export const CopyReadOnly: Story = {
  args: {
    ...shellArgs(shellCases.locked),
    copyText: shellArgs(shellCases.locked).viewValue,
  },
  play: async ({ args, canvas }) => {
    await expect(
      canvas.getByRole("button", { name: `Copy ${args.label}` }),
    ).toBeInTheDocument();
  },
};

/** Nothing set: no copy button. */
export const NoCopyWhenEmpty: Story = {
  args: { ...shellArgs(shellCases.empty), mode: "view", copyText: "" },
  play: async ({ args, canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: `Copy ${args.label}` }),
    ).toBeNull();
  },
};

/** An entry of a list: its label is only for screen readers. */
export const HiddenLabel: Story = {
  args: { mode: "edit", labelHidden: true },
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole("textbox", { name: args.label }),
    ).toBeVisible();
  },
};
