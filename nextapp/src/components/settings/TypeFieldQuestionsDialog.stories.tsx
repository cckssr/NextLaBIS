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
      initialValues: { OPERATOR: "Unknown" },
    });
  },
};

export const Both: Story = {
  args: {
    questions: {
      valuesToDelete: { [first.code]: 12 },
      missingValues: { OPERATOR: 3 },
    },
  },
};
