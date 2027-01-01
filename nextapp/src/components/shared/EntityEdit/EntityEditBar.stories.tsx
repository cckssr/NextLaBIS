import { Box, Checkbox } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, within } from "storybook/test";

import { EntityEditBar } from "./EntityEditBar.client";
import type { EntityEditField } from "./entityEditContext";

/** A changed field, or one that needs attention. */
const field = (
  label: string,
  state: Partial<EntityEditField> = {},
): EntityEditField => ({
  key: label,
  label,
  changed: true,
  hasError: false,
  ...state,
});

const meta = {
  title: "Shared/EntityEdit/EntityEditBar",
  component: EntityEditBar,
  args: {
    fields: [field("Sample name"), field("Particle size (nm)")],
    backup: "none",
    error: null,
    saving: false,
    locked: false,
    isNew: false,
    onDiscard: fn(),
    onSave: fn(),
    onShowField: fn(),
  },
  argTypes: {
    backup: {
      control: "inline-radio",
      options: ["none", "pending", "kept", "failed"],
    },
  },
} satisfies Meta<typeof EntityEditBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The number of changes opens a list that leads to the fields. */
export const Changes: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "2 unsaved changes" }),
    );
    await userEvent.click(
      await canvas.findByRole("button", { name: "Particle size (nm)" }),
    );
    await expect(args.onShowField).toHaveBeenCalledWith("Particle size (nm)");
  },
};

/** Nothing to save, so only leaving edit mode is offered. */
export const NoChanges: Story = {
  args: { fields: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Cancel" })).toBeVisible();
  },
};

/** A new entity has no view mode to go back to, and may need no values. */
export const NoChangesOfNewEntity: Story = {
  args: { fields: [], isNew: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
    await expect(canvas.queryByRole("button", { name: "Cancel" })).toBeNull();
  },
};

export const KeptInBrowser: Story = { args: { backup: "kept" } };

/** The browser refuses to store the changes, e.g. in private mode. */
export const NoBackup: Story = {
  args: { backup: "failed" },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.hover(
      canvas.getByRole("button", { name: /^2 unsaved changes/ }),
    );
    const tooltip = await within(canvasElement.ownerDocument.body).findByRole(
      "tooltip",
    );
    await expect(tooltip).not.toHaveTextContent("kept in this browser");
  },
};

/** Errors count from the moment a field shows them; a click leads to the next. */
export const FieldsNeedAttention: Story = {
  args: {
    fields: [
      field("Sample name", { hasError: true }),
      field("Batch number"),
      // Mandatory, never filled in.
      field("Synthesis date", { changed: false, hasError: true }),
    ],
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("2 unsaved changes")).toBeVisible();
    const errors = canvas.getByRole("button", {
      name: "2 fields need attention",
    });
    await expect(errors).toHaveStyle({
      color: getComputedStyle(errors).getPropertyValue(
        "--mantine-color-danger-text",
      ),
    });
    for (const label of ["Sample name", "Synthesis date", "Sample name"]) {
      await userEvent.click(errors);
      await expect(args.onShowField).toHaveBeenLastCalledWith(label);
    }
  },
};

/** Many changes scroll within the bar. */
export const ManyChanges: Story = {
  args: {
    fields: Array.from({ length: 60 }, (_, index) =>
      field(`Wavelength of measurement ${index + 1} (nm)`, {
        hasError: index % 20 === 3,
      }),
    ),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("60 unsaved changes"));
  },
};

/** A message no field can show, in several lines and with long words. */
export const NotSaved: Story = {
  args: {
    error: `Validation script: expiry must be after synthesis.\nBand gap (eV): ${"x".repeat(120)}`,
  },
};

/** An error on the server: the code leads to the entry in its log. */
export const ServerError: Story = {
  args: {
    error: "Saving failed. Your changes are still here; try again.",
    errorCode: "4f9c02e1",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(/4f9c02e1/);
  },
};

export const Saving: Story = { args: { saving: true } };

/** A found draft waits for a decision of the user. */
export const Locked: Story = { args: { locked: true, fields: [] } };

export const NarrowContainer: Story = {
  args: { backup: "failed" },
  decorators: [
    (Story) => (
      <Box w={320}>
        <Story />
      </Box>
    ),
  ],
};

/** With another label and a choice about saving; on a phone it wraps. */
export const WithOptions: Story = {
  args: {
    isNew: true,
    saveLabel: "Create",
    options: <Checkbox label="Create another" />,
  },
  decorators: [
    (Story) => (
      <Box w={358} data-testid="container">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const top = (element: Element) =>
      Math.round(element.getBoundingClientRect().bottom);
    // The buttons stay in one line.
    await expect(top(canvas.getByRole("button", { name: "Discard" }))).toBe(
      top(canvas.getByRole("button", { name: "Create" })),
    );
    const box = canvas.getByTestId("container");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};
