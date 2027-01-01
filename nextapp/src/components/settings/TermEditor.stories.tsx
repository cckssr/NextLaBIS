import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { SaveTerms } from "@/lib/masterdata/vocabulary";
import { TermEditor } from "./TermEditor.client";

const term = (code: string, label: string, more = {}) => ({
  code,
  label,
  description: "",
  official: true,
  isInternal: false,
  ...more,
});

const vocabulary = {
  code: "SOLVENTS",
  description: "Liquids",
  urlTemplate: "",
  isInternal: false,
  usedIn: [],
  terms: [
    term("HEXANE", "n-Hexane"),
    term("TOLUENE", "Toluene", { description: "Aromatic" }),
    term("WATER", ""),
  ],
};

const meta = {
  title: "Settings/TermEditor",
  component: TermEditor,
  parameters: { nextjs: { appDirectory: true } },
  args: { vocabulary, onSave: fn<SaveTerms>(async () => ({ ok: true })) },
} satisfies Meta<typeof TermEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

const withCodes = (...codes: string[]) =>
  expect.objectContaining({
    terms: codes.map((code) => expect.objectContaining({ code })),
  });

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.queryByText("Official")).toBeNull();
  },
};

/** Enter in the last row starts the next term. */
export const AddTerms: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add term" }));
    await expect(canvas.getByLabelText("Code of the new term")).toHaveFocus();
    await userEvent.keyboard("ethanol{Enter}");
    const codes = canvas.getAllByLabelText("Code of the new term");
    await expect(codes).toHaveLength(2);
    await expect(codes[1]).toHaveFocus();
    await userEvent.keyboard("dmso");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith(
      "SOLVENTS",
      withCodes("HEXANE", "TOLUENE", "WATER", "ETHANOL", "DMSO"),
    );
  },
};

/** Rows of a spreadsheet become terms; a name gets a code. */
export const PasteRows: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add term" }));
    await userEvent.paste("ETOH\tEthanol\tPolar\nDiethyl ether\n");
    const codes = canvas.getAllByLabelText<HTMLInputElement>(
      "Code of the new term",
    );
    await expect(codes.map(({ value }) => value)).toEqual([
      "ETOH",
      "DIETHYL_ETHER",
    ]);
    await expect(canvas.getByLabelText("Label of ETOH")).toHaveValue("Ethanol");
    await expect(canvas.getByLabelText("Label of DIETHYL_ETHER")).toHaveValue(
      "Diethyl ether",
    );
  },
};

/** A list that was changed in a spreadsheet can come back as a whole. */
export const PasteChanges: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add term" }));
    await userEvent.paste(
      "Code\tLabel\tDescription\nTOLUENE\tMethylbenzene\nWATER\tWater\tPolar\nDMSO",
    );
    await expect(canvas.getByLabelText("Label of TOLUENE")).toHaveValue(
      "Methylbenzene",
    );
    // Empty cells change nothing.
    await expect(canvas.getByLabelText("Description of TOLUENE")).toHaveValue(
      "Aromatic",
    );
    await expect(canvas.getByLabelText("Code of the new term")).toHaveValue(
      "DMSO",
    );
    await expect(canvas.getByText(/^3 unsaved changes/)).toBeVisible();
  },
};

/** The arrow keys on the handle move a term, and the focus goes with it. */
export const Reorder: Story = {
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole("button", { name: "Move HEXANE" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(
      canvas.getByRole("button", { name: "Move HEXANE" }),
    ).toHaveFocus();
    await expect(
      canvas.getByText("HEXANE is number 2 of 3 terms"),
    ).toBeInTheDocument();
    await expect(canvas.getByText(/^1 unsaved change/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSave).toHaveBeenCalledWith(
      "SOLVENTS",
      withCodes("TOLUENE", "HEXANE", "WATER"),
    );
  },
};

/** The errors of an empty row wait until the user wants to save. */
export const Errors: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const add = canvas.getByRole("button", { name: "Add term" });
    await userEvent.click(add);
    await userEvent.keyboard("water");
    await expect(canvas.getByText("This code is taken already")).toBeVisible();
    await userEvent.click(add);
    await expect(canvas.queryByText("Required")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("Required")).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** Entities have a removed term, so the user chooses another one for them. */
export const RemoveUsedTerm: Story = {
  args: {
    onSave: fn<SaveTerms>(async (_, { replacements }) =>
      replacements.TOLUENE
        ? { ok: true }
        : { ok: false, usedTerms: { TOLUENE: 12 } },
    ),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for TOLUENE" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Remove" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.click(
      dialog.getByRole("combobox", { name: "Instead of TOLUENE" }),
    );
    await userEvent.click(await screen.findByRole("option", { name: "WATER" }));
    await userEvent.click(
      dialog.getByRole("button", { name: "Replace and save" }),
    );
    await waitFor(() =>
      expect(args.onSave).toHaveBeenLastCalledWith(
        "SOLVENTS",
        expect.objectContaining({ replacements: { TOLUENE: "WATER" } }),
      ),
    );
  },
};

/** An administrator approves what users have added. */
export const UnofficialTerms: Story = {
  args: {
    vocabulary: {
      ...vocabulary,
      terms: [
        ...vocabulary.terms,
        term("ETOH", "Ethanol", { official: false }),
      ],
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "ETOH is official" }),
    );
    await expect(canvas.getByText(/^1 unsaved change/)).toBeVisible();
    await expect(
      canvas.getByRole("checkbox", { name: "WATER is official" }),
    ).toBeDisabled();
  },
};

/** The ELN needs the terms of openBIS; others can stand beside them. */
export const InternalTerms: Story = {
  args: {
    vocabulary: {
      ...vocabulary,
      isInternal: true,
      terms: [
        term("BOX", "Box", { isInternal: true }),
        term("RACK", "Rack", { isInternal: true }),
        term("SHELF", "Shelf"),
      ],
    },
  },
};

export const Empty: Story = {
  args: { vocabulary: { ...vocabulary, terms: [] } },
};

/** Discarded changes can come back. */
export const Discard: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Label of WATER"), "Water");
    await userEvent.click(canvas.getByRole("button", { name: /^Discard/ }));
    await expect(canvas.getByLabelText("Label of WATER")).toHaveValue("");
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await expect(canvas.getByLabelText("Label of WATER")).toHaveValue("Water");
  },
};

/** As many as a long list of a laboratory. */
export const Many: Story = {
  args: {
    vocabulary: {
      ...vocabulary,
      terms: Array.from({ length: 300 }, (_, index) =>
        term(`TERM_${index}`, `Term ${index}`),
      ),
    },
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
