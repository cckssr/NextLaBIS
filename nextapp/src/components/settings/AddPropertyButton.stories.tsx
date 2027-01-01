import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { getPropertyTypesMock } from "@/lib/masterdata/mockProvider";
import { AddPropertyButton } from "./AddPropertyButton.client";

const meta = {
  title: "Settings/AddPropertyButton",
  component: AddPropertyButton,
  args: {
    propertyTypes: getPropertyTypesMock(),
    sectionName: "Sample",
    loading: false,
    onAdd: fn(),
    onCreate: fn(),
  },
} satisfies Meta<typeof AddPropertyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Add property to Sample" }),
    );
    await expect(await screen.findByText(/^The first 50 of/)).toBeVisible();
    const search = screen.getByLabelText("Find a property type");
    await userEvent.type(search, "wavelength");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(args.onAdd).toHaveBeenCalledWith(
      expect.stringContaining("WAVELENGTH"),
    );
  },
};

export const NothingFound: Story = {
  args: { propertyTypes: [] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(
      await screen.findByText("No property type matches"),
    ).toBeVisible();
  },
};

export const Loading: Story = { args: { loading: true } };

/** For when none of the property types fits. */
export const CreateNew: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button"));
    await userEvent.click(
      await screen.findByRole("button", { name: "New property type" }),
    );
    await expect(args.onCreate).toHaveBeenCalled();
  },
};
