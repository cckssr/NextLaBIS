import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { getTypeChoicesMock } from "@/lib/masterdata/mockProvider";
import {
  EMPTY_ENTITY_TYPE,
  type EntityTypeSettings,
  type TypeChangeResult,
} from "@/lib/masterdata/typeSettings";
import { EntityTypeForm } from "./EntityTypeForm.client";

const meta = {
  title: "Settings/EntityTypeForm",
  component: EntityTypeForm,
  args: {
    kind: "OBJECT",
    choices: getTypeChoicesMock(),
    onSubmit: fn(
      async ({ code }: EntityTypeSettings): Promise<TypeChangeResult> => ({
        ok: true,
        code,
      }),
    ),
    onDone: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof EntityTypeForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The start of generated codes follows the code until the user writes one. */
export const NewObjectType: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText(/^Code/), "laser");
    await expect(
      canvas.getByLabelText(/^Generated codes start with/),
    ).toHaveValue("LAS");
    await userEvent.click(
      canvas.getByRole("button", { name: "Create and add fields" }),
    );
    await expect(args.onSubmit).toHaveBeenCalledWith(
      { ...EMPTY_ENTITY_TYPE, code: "LASER", generatedCodePrefix: "LAS" },
      expect.anything(),
    );
    await expect(args.onDone).toHaveBeenCalledWith("LASER");
  },
};

/** Collections have neither generated codes nor a main file. */
export const NewCollectionType: Story = { args: { kind: "COLLECTION" } };

export const NewDatasetType: Story = {
  args: { kind: "DATASET" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Protect from deletion")).toBeVisible();
    await expect(
      canvas.queryByLabelText(/^Generated codes start with/),
    ).toBeNull();
  },
};

export const Incomplete: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Create and add fields" }),
    );
    await expect(canvas.getAllByText("Required")).toHaveLength(2);
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

/** openBIS keeps the description of its own types. */
export const EditInternal: Story = {
  args: {
    isInternal: true,
    stored: {
      ...EMPTY_ENTITY_TYPE,
      code: "STORAGE_POSITION",
      generatedCodePrefix: "STO",
      validationPlugin: "DEFAULT_EXPERIMENT.date_range_validation",
    },
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByLabelText(/^Description/)).toBeDisabled();
    await userEvent.click(canvas.getByLabelText(/^Unique codes of components/));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onSubmit).toHaveBeenCalledWith(expect.anything(), {
      subcodeUnique: true,
    });
  },
};
