import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen } from "storybook/test";

import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { NewProjectDescription } from "./NewProjectDescription.client";

const meta = {
  title: "Entities/Create/NewProjectDescription",
  component: NewProjectDescription,
  args: { value: "", onChange: fn() },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <EntityEditProvider
        initialMode="edit"
        saveLabel="Create"
        onSave={async () => ({ ok: true })}
      >
        <NewProjectDescription value={value} onChange={setValue} />
      </EntityEditProvider>
    );
  },
} satisfies Meta<typeof NewProjectDescription>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Discarding empties it, and can be undone. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const description = canvas.getByRole("textbox", { name: "Description" });
    await userEvent.type(description, "Growth of thin films");
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(description).toHaveValue("");
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(description).toHaveValue("Growth of thin films");
  },
};

/** The field grows with the text. */
export const LongText: Story = {
  args: {
    value: Array.from(
      { length: 8 },
      (_, i) => `${i + 1}. Samples, methods, and people of this part.`,
    ).join("\n"),
  },
};
