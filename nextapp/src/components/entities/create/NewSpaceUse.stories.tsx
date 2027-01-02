import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";

import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { NewSpaceUse } from "./NewSpaceUse.client";

const meta = {
  title: "Entities/Create/NewSpaceUse",
  component: NewSpaceUse,
  args: { value: "NOTEBOOK", onChange: fn() },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <EntityEditProvider
        initialMode="edit"
        saveLabel="Create"
        onSave={async () => ({ ok: true })}
      >
        <NewSpaceUse value={value} onChange={setValue} />
      </EntityEditProvider>
    );
  },
} satisfies Meta<typeof NewSpaceUse>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Discarding goes back to the lab notebook. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText("Inventory"));
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByLabelText("Lab notebook")).toBeChecked();
  },
};
