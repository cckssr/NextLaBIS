import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { xrayDiffractionType } from "@/lib/mocks/objectTypes/xrayDiffraction";
import type { PropertyAssignment } from "@/lib/properties/model";
import { TypeFieldQuestionsDialog } from "./TypeFieldQuestionsDialog.client";

const { assignments } = xrayDiffractionType;
const [first, second] = assignments.map((a) => a.propertyType);
const operator: PropertyAssignment = {
  propertyType: { code: "OPERATOR", label: "Operator", dataType: "VARCHAR" },
  ordinal: 99,
  mandatory: true,
  showInEditView: true,
};

const meta = {
  title: "Settings/TypeFieldQuestionsDialog",
  component: TypeFieldQuestionsDialog,
  args: {
    kind: "OBJECT",
    questions: {
      valuesToDelete: { [first.code]: 12, [second.code]: 1 },
      missingValues: {},
    },
    assignments: [...assignments, operator],
    onSearchObjects: fn(async () => []),
    onCancel: fn(),
    onAnswer: fn(),
  },
} satisfies Meta<typeof TypeFieldQuestionsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LostValues: Story = {
  play: async ({ userEvent, args }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete values and save" }),
    );
    await expect(args.onAnswer).toHaveBeenCalledWith({
      deleteValuesOf: [first.code, second.code],
      ignoresTrash: false,
      initialValues: {},
    });
  },
};

export const MissingValues: Story = {
  args: { questions: { valuesToDelete: {}, missingValues: { OPERATOR: 3 } } },
  play: async ({ userEvent, args }) => {
    const save = await screen.findByRole("button", { name: "Save" });
    await userEvent.click(save);
    await expect(screen.getByText("Required")).toBeVisible();
    await expect(args.onAnswer).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/^Operator/), "Unknown");
    await userEvent.click(save);
    await expect(args.onAnswer).toHaveBeenCalledWith({
      deleteValuesOf: [],
      ignoresTrash: false,
      initialValues: { OPERATOR: "Unknown" },
    });
  },
};

/** Nobody can count values in the trash, and openBIS deletes them silently. */
export const OnlyInTrash: Story = {
  args: {
    questions: {
      valuesToDelete: {},
      missingValues: {},
      trash: { entityCount: 3, codes: [first.code] },
    },
  },
  play: async ({ userEvent, args }) => {
    await expect(
      await screen.findByText(/^The trash has 3 objects of this type/),
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Delete values and save" }),
    );
    await expect(args.onAnswer).toHaveBeenCalledWith({
      deleteValuesOf: [],
      initialValues: {},
      ignoresTrash: true,
    });
  },
};

export const Everything: Story = {
  args: {
    questions: {
      valuesToDelete: { [first.code]: 12 },
      missingValues: { OPERATOR: 3 },
      trash: { entityCount: 1, codes: [first.code] },
    },
  },
};
