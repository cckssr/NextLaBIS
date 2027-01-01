import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { TypeChangeResult } from "@/lib/masterdata/typeSettings";
import type { VocabularySettings } from "@/lib/masterdata/vocabulary";
import { VocabularyForm } from "./VocabularyForm.client";

const meta = {
  title: "Settings/VocabularyForm",
  component: VocabularyForm,
  args: {
    onSubmit: fn(
      async ({ code }: VocabularySettings): Promise<TypeChangeResult> => ({
        ok: true,
        code,
      }),
    ),
    onDone: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof VocabularyForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Code/), "solvents");
    await userEvent.type(canvas.getByLabelText("Description"), " Liquids ");
    await userEvent.click(
      canvas.getByRole("button", { name: "Create and add terms" }),
    );
    await expect(args.onSubmit).toHaveBeenCalledWith(
      { code: "SOLVENTS", description: "Liquids", urlTemplate: "" },
      [],
    );
    await expect(args.onDone).toHaveBeenCalledWith("SOLVENTS");
  },
};

/** In the form for a property type, no editor for the terms opens next. */
export const WithTerms: Story = {
  args: { withTerms: true },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Code/), "solvents");
    const terms = canvas.getByLabelText("Terms");
    await userEvent.type(terms, "Hexane{Enter}Hexane");
    const create = canvas.getByRole("button", { name: "Create vocabulary" });
    await userEvent.click(create);
    await expect(
      canvas.getByText("Row 2, HEXANE: This code is taken already"),
    ).toBeVisible();
    await userEvent.type(terms, "s");
    await userEvent.click(create);
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ code: "SOLVENTS" }),
      [
        expect.objectContaining({ code: "HEXANE", label: "Hexane" }),
        expect.objectContaining({ code: "HEXANES", label: "Hexanes" }),
      ],
    );
  },
};

/** The errors are there when the user leaves a field. */
export const Errors: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Code/), "my solvents");
    await userEvent.type(
      canvas.getByLabelText(/^Address/),
      "https://example.org",
    );
    await userEvent.tab();
    await expect(await canvas.findByText(/^Start with https/)).toBeVisible();
    await expect(canvas.getByLabelText(/^Code/)).toBeInvalid();
  },
};

/** The server knows it already. */
export const CodeTaken: Story = {
  args: {
    onSubmit: fn(async (): Promise<TypeChangeResult> => ({
      ok: false,
      fieldErrors: { code: "This code is taken already" },
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Code/), "SOLVENTS");
    await userEvent.click(
      canvas.getByRole("button", { name: "Create and add terms" }),
    );
    await expect(
      await canvas.findByText("This code is taken already"),
    ).toBeVisible();
  },
};

export const Existing: Story = {
  args: {
    stored: {
      code: "SOLVENTS",
      description: "Liquids",
      urlTemplate: "https://example.org/${term}",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText(/^Code/)).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
};
