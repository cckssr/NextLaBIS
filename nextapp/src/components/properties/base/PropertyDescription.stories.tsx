import { TextInput } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { fieldCaseArgs } from "@/lib/mocks/fieldCases/fieldCase";
import { shellCases } from "@/lib/mocks/fieldCases/shellCases";
import { varcharCodec } from "@/lib/properties/codecs/textCodecs";
import { PropertyDescription } from "./PropertyDescription.client";

const { label, description = "" } = fieldCaseArgs(
  shellCases.typical,
  varcharCodec,
);

const meta = {
  title: "Properties/Building blocks/PropertyDescription",
  component: PropertyDescription,
  args: { label, description },
  // Room for the tooltip above.
  decorators: [
    (Story) => (
      <div data-mode="edit" style={{ paddingTop: 80 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PropertyDescription>;

export default meta;
type Story = StoryObj<typeof meta>;

/** View mode or a locked field: there is no input, so the icon itself gets the focus. */
export const WithoutInput: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(
      canvas.getByRole("button", { name: `About ${label}` }),
    ).toHaveFocus();
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      description,
    );
  },
};

/** Edit mode: Tab goes to the input, and the description opens there. */
export const WithInput: Story = {
  args: { inputId: "described-input" },
  render: (args) => (
    <>
      <PropertyDescription {...args} />
      <TextInput id={args.inputId} aria-label={args.label} />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: label });
    await expect(input).toHaveAttribute("aria-description", description);

    await userEvent.tab();
    await expect(input).toHaveFocus();
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      description,
    );
    // Escape closes it, because it can cover something.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    await expect(input).toHaveFocus();

    await userEvent.tab();
    await expect(input).not.toHaveFocus();
    // With the mouse, only the icon opens it.
    await userEvent.click(input);
    await userEvent.keyboard("a");
    await expect(screen.queryByRole("tooltip")).toBeNull();
  },
};
