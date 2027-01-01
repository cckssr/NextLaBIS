import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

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
    const findText = () =>
      canvas.findByRole("textbox", { name: "Description" }, { timeout: 5000 });
    await userEvent.click(await findText());
    await userEvent.keyboard("Growth of thin films");
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await waitFor(async () => expect(await findText()).toHaveTextContent(/^$/));
    // The toolbar has an Undo as well.
    const discarded = within(await screen.findByRole("alert"));
    await userEvent.click(discarded.getByRole("button", { name: "Undo" }));
    await waitFor(async () =>
      expect(await findText()).toHaveTextContent("Growth of thin films"),
    );
  },
};

/** The field grows with the text. */
export const LongText: Story = {
  args: {
    value: Array.from(
      { length: 8 },
      (_, i) => `<p>Part ${i + 1}: samples, methods, and people.</p>`,
    ).join(""),
  },
};
