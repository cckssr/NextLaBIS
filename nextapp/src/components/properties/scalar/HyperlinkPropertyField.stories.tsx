import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { useState } from "react";
import { expect, fn, within } from "storybook/test";

import {
  HYPERLINK_ERRORS,
  hyperlinkCodec,
} from "../../../lib/properties/hyperlinkCodecs";
import { fieldCaseArgs } from "../../../lib/mocks/fieldCases/fieldCase";
import { hyperlinkCases } from "../../../lib/mocks/fieldCases/hyperlinkCases";
import { PROPERTY_LAYOUT_MIN_WIDTH } from "../../../lib/properties/model";
import {
  HyperlinkPropertyField,
  type HyperlinkPropertyFieldProps,
} from "./HyperlinkPropertyField.client";

const args = (name: keyof typeof hyperlinkCases) =>
  fieldCaseArgs(hyperlinkCases[name], hyperlinkCodec);

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: HyperlinkPropertyFieldProps) {
  const [value, setValue] = useState(args.value);
  return (
    <HyperlinkPropertyField
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/HyperlinkPropertyField",
  component: HyperlinkPropertyField,
  args: {
    ...args("typical"),
    mode: "edit",
    onChange: fn(),
    onBlur: fn(),
    onValidationChange: fn(),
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
      <Box maw={480}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof HyperlinkPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const View: Story = {
  args: { mode: "view" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link");
    await expect(link).toHaveAttribute(
      "href",
      "https://example.org/protocols/scintillation-v3",
    );
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  },
};

export const ViewEmpty: Story = {
  args: { ...args("empty"), mode: "view" },
};

/** Creating an object: empty input with an example as placeholder. */
export const EditEmpty: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox", { name: args.label });
    await expect(input).toHaveAttribute(
      "placeholder",
      "e.g. https://example.org/protocol",
    );
    await userEvent.type(input, "https://example.org/a");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "https://example.org/a",
    );
  },
};

export const EditFilled: Story = {};

export const Mandatory: Story = {
  args: args("mandatoryEmpty"),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

export const WithHint: Story = {
  args: { ...args("empty"), hint: "Link to the protocol in the group wiki" },
};

/** A form-level error, e.g. a mandatory value missing on save. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...args("mandatoryEmpty"), error: "Required" },
};

/**
 * Free text is not a link: the error appears on blur, the form
 * keeps the last valid value and learns the error through
 * `onValidationChange`.
 */
export const InvalidInput: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "see wiki");
    await expect(canvas.queryByText(HYPERLINK_ERRORS.invalid)).toBeNull();
    await userEvent.tab();
    await expect(canvas.getByText(HYPERLINK_ERRORS.invalid)).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(
      HYPERLINK_ERRORS.invalid,
    );

    await userEvent.clear(input);
    await userEvent.type(input, "https://protocols.example.org");
    await expect(canvas.queryByText(HYPERLINK_ERRORS.invalid)).toBeNull();
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "https://protocols.example.org",
    );
    await expect(args.onValidationChange).toHaveBeenLastCalledWith(null);
  },
};

/**
 * An address without scheme ("www.example.org/a", "example.org") is accepted:
 * `https://` is added, and the input shows it after blur.
 */
export const AddsScheme: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "www.example.org/a");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "https://www.example.org/a",
    );
    await userEvent.tab();
    await expect(input).toHaveValue("https://www.example.org/a");
    await expect(canvas.queryByText(HYPERLINK_ERRORS.invalid)).toBeNull();

    await userEvent.clear(input);
    await userEvent.type(input, "example.org");
    await expect(args.onChange).toHaveBeenLastCalledWith("https://example.org");
  },
};

/** openBIS also accepts `ftp://`; the operating system opens such links. */
export const FtpLink: Story = {
  args: { ...args("ftp"), mode: "view" },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("link")).toHaveAttribute("href", args.value);
  },
};

/** An `ftp://` address is kept as typed. */
export const TypingFtp: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(
      canvas.getByRole("textbox"),
      "ftp://ftp.example.org/run.zip",
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "ftp://ftp.example.org/run.zip",
    );
  },
};

/** Other schemes (`javascript:`, `file:`, `mailto:`) are rejected on input. */
export const RejectsOtherSchemes: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "javascript:alert(1)");
    await userEvent.tab();
    await expect(canvas.getByText(HYPERLINK_ERRORS.invalid)).toBeVisible();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Clearing the input unsets the property. */
export const Clearing: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole("textbox"));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** Pasted text with surrounding spaces is trimmed on blur. */
export const TrimsWhitespace: Story = {
  args: args("empty"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.paste("  https://example.org/a  ");
    await userEvent.tab();
    await expect(input).toHaveValue("https://example.org/a");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "https://example.org/a",
    );
  },
};

/** A stored value without scheme: shown as text with the error, no link. */
export const ErrorInView: Story = {
  args: { ...args("invalid"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText(HYPERLINK_ERRORS.invalid)).toBeVisible();
  },
};

/** A stored `javascript:` URL must never become a link. */
export const UnsafeSchemeInView: Story = {
  args: { ...args("unsafe"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText(/javascript:/)).toBeVisible();
  },
};

/** Editing a stored invalid value starts from it, so it can be corrected. */
export const EditInvalidStored: Story = {
  args: args("invalid"),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("see wiki page");
    await userEvent.clear(input);
    await userEvent.type(input, "https://protocols.example.org/qd");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "https://protocols.example.org/qd",
    );
  },
};

export const ReadOnly: Story = {
  args: args("locked"),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByRole("link")).toBeVisible();
  },
};

export const ReadOnlyEmpty: Story = {
  args: args("lockedEmpty"),
};

export const LongLabel: Story = {
  args: args("longLabel"),
};

/** A very long URL is cut off with an ellipsis; the tooltip shows all of it. */
export const LongUrl: Story = {
  args: { ...args("longUrl"), mode: "view" },
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByRole("link");
    await expect(link.scrollWidth).toBeGreaterThan(link.clientWidth);
    await userEvent.hover(link);
    const tooltip = await within(document.body).findByRole("tooltip");
    await expect(tooltip).toHaveTextContent(
      "https://protocols.example.org/quantum-dots/cdse-zns/core-shell-synthesis/version-3/appendix-b/purification-by-repeated-precipitation-and-redispersion?revision=2026-03-01&section=washing-steps&highlight=ethanol-hexane-ratio",
    );
  },
};

/** The smallest width a HYPERLINK field ("wide") must support. */
export const NarrowContainer: Story = {
  args: { ...args("longUrl"), mode: "view" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link");
    await expect(link.scrollWidth).toBeGreaterThan(link.clientWidth);
    await expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(
      PROPERTY_LAYOUT_MIN_WIDTH.wide,
    );
    // No horizontal scrollbar: nothing may stick out of the container
    // (the hidden "opens in a new tab" text once did).
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_LAYOUT_MIN_WIDTH.wide}>
        <Story />
      </Box>
    ),
  ],
};

/** The edit input at the minimum width, with an error. */
export const NarrowContainerEdit: Story = {
  args: { ...args("mandatoryEmpty"), error: "Required" },
  decorators: NarrowContainer.decorators,
};

/** A stored value that is not text (JSON number): invalid, shown as text. */
export const NativeRawValue: Story = {
  args: { ...args("native"), mode: "view" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText(HYPERLINK_ERRORS.notText)).toBeVisible();
  },
};
