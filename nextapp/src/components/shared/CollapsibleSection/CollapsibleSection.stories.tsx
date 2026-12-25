import { Button, Text, TextInput } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import { CollapsibleSection } from "./CollapsibleSection.client";
import { revealInSections } from "./sectionEvents";

const meta = {
  title: "Shared/CollapsibleSection",
  component: CollapsibleSection,
  args: {
    id: "synthesis",
    title: "Synthesis",
    order: 2,
    size: "h3",
    children: <TextInput label="Solvent" defaultValue="Toluene" />,
  },
  argTypes: { children: { control: false }, actions: { control: false } },
} satisfies Meta<typeof CollapsibleSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Open at first. The content keeps its input while it is collapsed. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Synthesis" });
    const input = canvas.getByLabelText("Solvent");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.type(input, ", dry");
    await userEvent.click(toggle);
    await expect(input).not.toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(input).toBeVisible();
    await expect(input).toHaveValue("Toluene, dry");
  },
};

export const Collapsed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Synthesis" }));
    await expect(canvas.getByLabelText("Solvent")).not.toBeVisible();
  },
};

/** Actions stay usable in a collapsed section. */
export const WithActions: Story = {
  args: { actions: <Button variant="default">Edit</Button> },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Synthesis" }));
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible();
  },
};

/** Only a heading, e.g. of an empty list. */
export const NotCollapsible: Story = {
  args: { collapsible: false, children: <Text size="sm">Nothing yet</Text> },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(
      canvas.getByRole("region", { name: "Synthesis" }),
    ).toBeVisible();
  },
};

/** Sections in a section: revealing an element opens all around it at once. */
export const Nested: Story = {
  args: {
    title: "Properties",
    id: "nested",
    children: (
      <CollapsibleSection
        id="nested-storage"
        title="Storage"
        order={3}
        size="h4"
      >
        <TextInput label="Temperature" />
      </CollapsibleSection>
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText("Temperature");
    await userEvent.click(canvas.getByRole("button", { name: "Storage" }));
    await userEvent.click(canvas.getByRole("button", { name: "Properties" }));
    await expect(input).not.toBeVisible();
    revealInSections(input);
    input.focus();
    await expect(input).toHaveFocus();
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Storage" })).toHaveAttribute(
        "aria-expanded",
        "true",
      ),
    );
  },
};

/** The user's choice wins over the start on a phone. */
export const CollapsedOnPhone: Story = {
  args: { collapsedOnPhone: true },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Synthesis" });
    await waitFor(() =>
      expect(toggle).toHaveAttribute("aria-expanded", "false"),
    );
    await userEvent.click(toggle);
    await expect(canvas.getByLabelText("Solvent")).toBeVisible();
  },
};

export const LongTitle: Story = {
  args: {
    title:
      "Temperature-dependent photoluminescence measurement conditions and Donaudampfschifffahrtsgesellschaftskapitänskajüte",
  },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
