import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { getTypeChoicesMock } from "@/lib/masterdata/mockProvider";
import type { TypeKind } from "@/lib/masterdata/model";
import type {
  EntityTypeSettings,
  TypeChangeResult,
} from "@/lib/masterdata/typeSettings";
import { NewEntityTypeDialog } from "./NewEntityTypeDialog.client";

const meta = {
  title: "Settings/NewEntityTypeDialog",
  component: NewEntityTypeDialog,
  args: {
    kind: "OBJECT",
    opened: true,
    onClose: fn(),
    onLoadChoices: async () => getTypeChoicesMock(),
    onCreate: fn(
      async (
        _kind: TypeKind,
        { code }: EntityTypeSettings,
      ): Promise<TypeChangeResult> => ({ ok: true, code }),
    ),
    onCreated: fn(),
  },
} satisfies Meta<typeof NewEntityTypeDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.type(await screen.findByLabelText(/^Code/), "laser");
    await userEvent.click(
      screen.getByRole("button", { name: "Create and add properties" }),
    );
    await expect(args.onCreated).toHaveBeenCalledWith("LASER");
  },
};

export const DatasetType: Story = { args: { kind: "DATASET" } };
