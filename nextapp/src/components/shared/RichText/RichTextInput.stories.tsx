import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box, Fieldset, Input, TextInput } from "@mantine/core";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import {
  richTextElnFormats,
  richTextImported,
  richTextLong,
  richTextReport,
} from "@/lib/mocks/mockRichText";
import { RichTextInput, type RichTextInputProps } from "./RichTextInput.client";
import { clickIntoText } from "./useStoryEditor";

const LABEL = "Evaluation";
const ID = "evaluation";

/** Passes changes back as a form does. */
function InputWithState(props: RichTextInputProps) {
  const [value, setValue] = useState(props.value);
  return (
    <RichTextInput
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next ?? "");
        props.onChange(next);
      }}
    />
  );
}

const meta = {
  title: "Shared/RichText/RichTextInput",
  component: RichTextInput,
  args: {
    id: ID,
    label: LABEL,
    labelledBy: `${ID}-label`,
    value: richTextReport,
    onChange: fn(),
    onFocus: fn(),
    onBlur: fn(),
  },
  render: (args) => <InputWithState {...args} />,
  decorators: [
    (Story) => (
      <Box maw={720}>
        <Input.Label id={`${ID}-label`} labelElement="div">
          {LABEL}
        </Input.Label>
        <Story />
        <TextInput label="Next field" mt="md" />
      </Box>
    ),
  ],
} satisfies Meta<typeof RichTextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

/** The editor loads on demand. */
const findText = (canvas: Canvas) =>
  canvas.findByRole("textbox", { name: LABEL }, { timeout: 5000 });

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await findText(canvas)).toBeVisible();
    await expect(
      canvas.getByRole("toolbar", { name: "Formatting of Evaluation" }),
    ).toBeVisible();
  },
};

/** What the user types becomes HTML like that of the ELN. */
export const Empty: Story = {
  args: { value: "" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await findText(canvas));
    await userEvent.keyboard("Mass loss below 0.5 %");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "<p>Mass loss below 0.5 %</p>",
    );
  },
};

/**
 * Opening and leaving a text writes nothing, although the editor would write
 * parts of it differently. Undoing a change reports the stored text again.
 */
export const KeepsStoredText: Story = {
  args: { value: richTextElnFormats },
  play: async ({ canvas, userEvent, args }) => {
    const text = await findText(canvas);
    await userEvent.click(text);
    await userEvent.tab();
    await expect(args.onBlur).toHaveBeenCalled();
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByText("Centred"));
    await userEvent.keyboard("x");
    await expect(args.onChange).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(args.value);
  },
};

/** Deleting all text unsets the value. */
export const Clearing: Story = {
  args: { value: "<p>Old</p>" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await findText(canvas));
    await userEvent.keyboard("{Control>}a{/Control}{Backspace}");
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** "- " and "1. " start a list, "## " a heading; "> 5" and "a*b*c" stay text. */
export const FormatsWhileTyping: Story = {
  args: { value: "" },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(await findText(canvas));
    await userEvent.keyboard(
      "## Run{Enter}> 5 nm, a*b*c{Enter}- one{Enter}two",
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "<h2>Run</h2><p>&gt; 5 nm, a*b*c</p><ul><li>one</li><li>two</li></ul>",
    );
  },
};

/**
 * The toolbar is one stop for Tab; the arrow keys move within it. Alt+F10
 * leads there from the text and Escape back.
 */
export const ToolbarByKeyboard: Story = {
  args: { value: "<p>Pure</p>" },
  play: async ({ canvas, userEvent, args }) => {
    const text = await findText(canvas);
    await userEvent.tab();
    const style = canvas.getByRole("button", { name: /^Paragraph style/ });
    await expect(style).toHaveFocus();
    await userEvent.tab();
    await expect(text).toHaveFocus();

    await userEvent.keyboard("{Control>}a{/Control}{Alt>}{F10}{/Alt}");
    await expect(style).toHaveFocus();
    // Past the lists and the quote.
    await userEvent.keyboard("{ArrowRight>4/}");
    await expect(canvas.getByRole("button", { name: "Bold" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "<p><strong>Pure</strong></p>",
    );
    await waitFor(() => expect(text).toHaveFocus());

    await userEvent.keyboard("{Alt>}{F10}{/Alt}{Escape}");
    await waitFor(() => expect(text).toHaveFocus());

    // Undo was used last and is now disabled, so another button gets the focus.
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await userEvent.keyboard("{Alt>}{F10}{/Alt}");
    await expect(canvas.getByRole("toolbar")).toContainElement(
      document.activeElement as HTMLElement,
    );
  },
};

/**
 * In a list, Tab indents the item, like in the ELN. Escape and then Tab leaves
 * the text, so nobody is caught in it.
 */
export const TabInList: Story = {
  args: { value: "<ul><li>one</li><li>two</li></ul>" },
  play: async ({ canvas, userEvent, args }) => {
    const text = await findText(canvas);
    await clickIntoText(userEvent, canvas.getByText("two"));
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "<ul><li>one<ul><li>two</li></ul></li></ul>",
    );
    await expect(text).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await userEvent.tab();
    await expect(
      canvas.getByRole("textbox", { name: "Next field" }),
    ).toHaveFocus();
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
};

/** Images cannot be stored yet; the text around them is pasted. */
export const PasteImage: Story = {
  args: { value: "" },
  play: async ({ canvas, args }) => {
    const text = await findText(canvas);
    text.focus();
    const clipboardData = new DataTransfer();
    clipboardData.setData(
      "text/html",
      '<p style="font-family:Calibri;color:red">Lane <b>3</b></p><img src="data:image/png;base64,iVBORw0KGgo=">',
    );
    text.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(
        "<p>Lane <strong>3</strong></p>",
      ),
    );
    await expect(
      await screen.findByText("Images are not supported yet"),
    ).toBeInTheDocument();
  },
};

/**
 * A script has written code, which the editor cannot keep. It says so before
 * anything gets lost.
 */
export const FormattingAtRisk: Story = {
  args: { value: richTextImported },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      await canvas.findByText(/This text contains code\./, undefined, {
        timeout: 5000,
      }),
    ).toBeVisible();
    await expect(canvas.queryByRole("toolbar")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Edit anyway" }));
    const text = await findText(canvas);
    await waitFor(() => expect(text).toHaveFocus());
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** The toolbar stays in view while a long text scrolls. */
export const LongText: Story = {
  args: { value: richTextLong },
  play: async ({ canvas }) => {
    await findText(canvas);
    canvas.getByText(/^Day 20:/).scrollIntoView();
    const { top } = canvas.getByRole("toolbar").getBoundingClientRect();
    await expect(Math.round(top)).toBe(0);
    window.scrollTo(0, 0);
  },
};

export const Invalid: Story = {
  args: { value: "", invalid: true, required: true },
  play: async ({ canvas }) => {
    const text = await findText(canvas);
    await expect(text).toHaveAttribute("aria-invalid", "true");
    await expect(text).toHaveAttribute("aria-required", "true");
  },
};

/** Too narrow for all buttons: the toolbar is one line that scrolls. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <Box w={280} data-testid="narrow">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    await findText(canvas);
    const toolbar = canvas.getByRole("toolbar");
    await expect(toolbar.clientHeight).toBeLessThan(70);
    await expect(canvas.getByTestId("narrow").scrollWidth).toBe(280);
  },
};

/** E.g. after a click on *Edit*, if the text is the only field. */
export const AutoFocus: Story = {
  args: { value: "<p>Pure</p>", autoFocus: true },
  play: async ({ canvas }) => {
    const text = await findText(canvas);
    await waitFor(() => expect(text).toHaveFocus());
  },
};

/** In a disabled fieldset, e.g. while saving, the text cannot be changed. */
export const Disabled: Story = {
  args: { value: "<p>Pure</p>" },
  decorators: [
    (Story) => (
      <Fieldset variant="unstyled" disabled>
        <Story />
      </Fieldset>
    ),
  ],
  play: async ({ canvas, userEvent, args }) => {
    const text = await findText(canvas);
    await expect(canvas.getByRole("button", { name: "Bold" })).toBeDisabled();
    await userEvent.click(text);
    await userEvent.keyboard("x{Enter}");
    await userEvent.paste("y");
    await expect(text).toHaveTextContent(/^Pure$/);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
