import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { clipboardWrite, stubClipboard } from "@/lib/mocks/clipboardStub";
import { fieldCaseArgs } from "@/lib/mocks/fieldCases/fieldCase";
import { richTextCases } from "@/lib/mocks/fieldCases/richTextCases";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { multilineVarcharCodec } from "@/lib/properties/codecs/textCodecs";
import {
  RichTextPropertyField,
  type RichTextPropertyFieldProps,
} from "./RichTextPropertyField.client";

const args = (name: keyof typeof richTextCases) =>
  fieldCaseArgs(richTextCases[name], multilineVarcharCodec);

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: RichTextPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  const [edited, setEdited] = useState(false);
  // An edit replaces an invalid stored value, so its error is gone.
  const isReplaced = edited && args.invalidValue !== undefined;
  return (
    <RichTextPropertyField
      {...args}
      {...(isReplaced && { invalidValue: undefined, error: undefined })}
      value={value}
      onChange={(next) => {
        setValue(next);
        setEdited(true);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/Fields/RichTextPropertyField",
  component: RichTextPropertyField,
  args: {
    ...args("typical"),
    mode: "edit",
    onChange: fn(),
    onBlur: fn(),
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
  render: (args) => (
    <ControlledField
      key={`${args.mode}-${String(args.value)}-${args.invalidValue}`}
      {...args}
    />
  ),
  decorators: [
    (Story) => (
      <Box maw={960}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof RichTextPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

/** The editor loads on demand. */
const findText = (canvas: Canvas, name: string) =>
  canvas.findByRole("textbox", { name }, { timeout: 5000 });

/** The copy button copies the text with its formatting. */
export const View: Story = {
  args: { mode: "view" },
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("table")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Copy Evaluation" }),
    );
    const [item] = clipboardWrite.mock.calls[0][0];
    const html = await (await item.getType("text/html")).text();
    await expect(html).toContain("<strong>oleate ligand shell</strong>");
    const plain = await (await item.getType("text/plain")).text();
    await expect(plain).toContain("Run\tRate (K/min)\tOnset (°C)");
  },
};

export const ViewEmpty: Story = {
  args: { ...args("empty"), mode: "view" },
};

/** Colours, sizes, markers, and media as the ELN shows them. */
export const ViewElnFormats: Story = {
  args: { ...args("elnFormats"), mode: "view" },
};

/** On small screens a long text collapses behind "Show more". */
export const ViewMobile: Story = {
  args: { mode: "view" },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: "Show more" }),
    ).toBeVisible();
  },
};

/** A click on the label leads into the text. */
export const EditEmpty: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const text = await findText(canvas, args.label);
    await userEvent.click(canvas.getByText(args.label));
    await expect(text).toHaveFocus();
    await userEvent.keyboard("Pure");
    await expect(args.onChange).toHaveBeenLastCalledWith("<p>Pure</p>");
  },
};

export const EditFilled: Story = {
  play: async ({ canvas, args }) => {
    await expect(await findText(canvas, args.label)).toBeVisible();
  },
};

/** Without markup: becomes HTML only with the first change. */
export const EditPlainText: Story = {
  args: args("plain"),
  play: async ({ canvas, userEvent, args }) => {
    await findText(canvas, args.label);
    await userEvent.click(canvas.getByText("Repeat with 3 mg."));
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.keyboard(" Done.");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "<p>Melting near 10 °C (T&lt;300 K).<br>No glass transition.</p><p>Repeat with 3 mg. Done.</p>",
    );
  },
};

/** Code from a script: the user decides before it is removed. */
export const EditImported: Story = {
  args: args("imported"),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole(
        "button",
        { name: "Edit anyway" },
        { timeout: 5000 },
      ),
    ).toBeVisible();
  },
};

export const Mandatory: Story = {
  args: { mandatory: true },
  play: async ({ canvas, args }) => {
    await expect(await findText(canvas, args.label)).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: { ...args("short"), hint: "Interpretation only, no raw data." },
  play: async ({ canvas, args }) => {
    await expect(
      await findText(canvas, args.label),
    ).toHaveAccessibleDescription(/^Interpretation only/);
  },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...args("empty"), error: "Required" },
  play: async ({ canvas, args }) => {
    const text = await findText(canvas, args.label);
    await expect(text).toHaveAttribute("aria-invalid", "true");
    await expect(text).toHaveAccessibleDescription(/^Required/);
  },
};

/** A list stored in a single-value property: shown as text, with the error. */
export const ErrorInView: Story = {
  args: { ...args("invalid"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Run one,Run two")).toBeVisible();
    await expect(canvas.getByText(/is a list/)).toBeVisible();
  },
};

/** Leaving the field without typing commits nothing; an edit ends the error. */
export const EditInvalidStored: Story = {
  args: args("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    const text = await findText(canvas, args.label);
    await expect(text).toHaveTextContent("Run one,Run two");
    await userEvent.click(text);
    await userEvent.tab();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(canvas.getByText(/is a list/)).toBeVisible();
    await userEvent.click(text);
    await userEvent.keyboard("x");
    await expect(canvas.queryByText(/is a list/)).toBeNull();
  },
};

/** The lock icon stays next to the first line. */
export const ReadOnly: Story = {
  args: {
    ...args("document"),
    readOnly: true,
    readOnlyReason: "a script in openBIS manages this value",
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText(/^Not editable/)).toBeInTheDocument();
  },
};

export const ReadOnlyEmpty: Story = {
  args: { ...args("empty"), readOnly: true },
};

export const LongLabel: Story = {
  args: {
    ...args("short"),
    label:
      "Evaluation of all heating and cooling runs including deviations from the protocol",
  },
};

/** The smallest width of a field: the toolbar scrolls in one line. */
export const NarrowContainer: Story = {
  args: { error: "Required" },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH}>
        <Story />
      </Box>
    ),
  ],
};

/** The same width in view mode. */
export const NarrowContainerView: Story = {
  ...NarrowContainer,
  args: { ...NarrowContainer.args, mode: "view" },
};
