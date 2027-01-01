import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { getTypeChoicesMock } from "@/lib/masterdata/mockProvider";
import {
  EMPTY_PROPERTY_TYPE,
  type PropertyTypeSettings,
  type TypeChangeResult,
} from "@/lib/masterdata/typeSettings";
import { PropertyTypeForm } from "./PropertyTypeForm.client";

const wavelength: PropertyTypeSettings = {
  ...EMPTY_PROPERTY_TYPE,
  code: "WAVELENGTH_NM",
  label: "Wavelength (nm)",
  description: "Of the laser",
  dataType: "INTEGER",
};

const meta = {
  title: "Settings/PropertyTypeForm",
  component: PropertyTypeForm,
  args: {
    choices: getTypeChoicesMock(),
    onSubmit: fn(
      async ({ code }: PropertyTypeSettings): Promise<TypeChangeResult> => ({
        ok: true,
        code,
      }),
    ),
    onCreateVocabulary: fn(async ({ code }) => ({ ok: true as const, code })),
    onDone: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof PropertyTypeForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The code follows the label until the user writes one. */
export const New: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Label/), "Wavelength (nm)");
    await expect(canvas.getByLabelText(/^Code/)).toHaveValue("WAVELENGTH_NM");
    await userEvent.type(canvas.getByLabelText(/^Description/), "Of the laser");
    await userEvent.click(canvas.getByRole("combobox", { name: /^Data type/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^INTEGER/ }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Create property type" }),
    );
    await expect(args.onSubmit).toHaveBeenCalledWith(
      wavelength,
      expect.anything(),
    );
    await expect(args.onDone).toHaveBeenCalledWith("WAVELENGTH_NM");
  },
};

/** What is missing shows at the field. */
export const Incomplete: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Code/), "ä b");
    await userEvent.click(
      canvas.getByRole("button", { name: "Create property type" }),
    );
    await expect(canvas.getAllByText("Required")).toHaveLength(2);
    await expect(
      canvas.getByText(/^Use only letters without accents/),
    ).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

/** A choice from terms needs the vocabulary they are from. */
export const Vocabulary: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: /^Data type/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^CONTROLLEDVOCABULARY/ }),
    );
    await expect(
      canvas.getByRole("combobox", { name: /^Vocabulary/ }),
    ).toBeVisible();
  },
};

/** A missing vocabulary does not end the work on the property type. */
export const NewVocabulary: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: /^Data type/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^CONTROLLEDVOCABULARY/ }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "New vocabulary" }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText(/^Code/), "solvents");
    await userEvent.type(dialog.getByLabelText("Terms"), "Hexane");
    await userEvent.click(
      dialog.getByRole("button", { name: "Create vocabulary" }),
    );
    await waitFor(() =>
      expect(canvas.getByRole("combobox", { name: /^Vocabulary/ })).toHaveValue(
        "SOLVENTS",
      ),
    );
    // It is not the form of the property type that was sent.
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(canvas.queryByText("Required")).toBeNull();
  },
};

/** Only the label, the description, and some data types can change. */
export const Edit: Story = {
  args: { stored: wavelength, usageCount: 3 },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText(/^Code/)).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("combobox", { name: /^Data type/ }));
    await expect(screen.queryByRole("option", { name: /^BOOLEAN/ })).toBeNull();
    await userEvent.click(await screen.findByRole("option", { name: /^REAL/ }));
    await expect(canvas.getByText(/no way back/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSubmit).toHaveBeenCalledWith(expect.anything(), {
      dataType: "REAL",
    });
  },
};

/** XML can be a spreadsheet, and can follow a schema. */
export const EditXml: Story = {
  args: {
    stored: {
      ...wavelength,
      code: "PEAKS",
      label: "Peaks",
      dataType: "XML",
      widget: "Spreadsheet",
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: /^Shown as/ }),
    ).toHaveValue("Spreadsheet");
  },
};

/** A widget of another program stays, also after a look at other data types. */
export const UnknownWidget: Story = {
  args: {
    stored: {
      ...wavelength,
      dataType: "MULTILINE_VARCHAR",
      widget: "Other program",
    },
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    for (const name of [/^VARCHAR/, /^MULTILINE_VARCHAR/]) {
      await userEvent.click(
        canvas.getByRole("combobox", { name: /^Data type/ }),
      );
      await userEvent.click(await screen.findByRole("option", { name }));
    }
    await expect(
      canvas.getByRole("combobox", { name: /^Shown as/ }),
    ).toHaveValue("Other program");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
};

export const CodeTaken: Story = {
  args: {
    onSubmit: fn(async () => ({
      ok: false as const,
      fieldErrors: { code: "This code is taken already" },
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/^Label/), "Name");
    await userEvent.type(canvas.getByLabelText(/^Description/), "Name");
    await userEvent.click(
      canvas.getByRole("button", { name: "Create property type" }),
    );
    await expect(
      await canvas.findByText("This code is taken already"),
    ).toBeVisible();
  },
};
