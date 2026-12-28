import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen } from "storybook/test";

import { getNewObjectMock } from "@/lib/objects/newObjectProvider";
import { toPlaceId } from "@/lib/utils/entityHref";
import { PlaceSelect } from "./PlaceSelect.client";

const places = getNewObjectMock({ typeCode: "XRD" })?.places ?? [];
const collection = places.find((place) => place.code === "QD_BATCH_001")!;

const meta = {
  title: "Entities/Create/PlaceSelect",
  component: PlaceSelect,
  args: {
    label: "Project or collection",
    places,
    value: null,
    onChange: fn(),
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <PlaceSelect
        {...args}
        value={value}
        onChange={(placeId) => {
          setValue(placeId);
          args.onChange(placeId);
        }}
      />
    );
  },
} satisfies Meta<typeof PlaceSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Found by a part of the path; Enter takes the only match. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await userEvent.type(input, "qd_char batch_001{Enter}");
    await expect(args.onChange).toHaveBeenCalledWith(toPlaceId(collection));
    await expect(canvas.getByText(collection.identifier!)).toBeVisible();
  },
};

export const Chosen: Story = { args: { value: toPlaceId(collection) } };

export const NoMatch: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "nowhere");
    await expect(
      await screen.findByText("No matching project or collection"),
    ).toBeVisible();
  },
};

export const Invalid: Story = {
  args: { error: "Choose a project or collection" },
};

export const Disabled: Story = { args: { disabled: true } };
