import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen } from "storybook/test";

import { getTypeChoicesMock } from "@/lib/masterdata/mockProvider";
import type {
  PropertyTypeSettings,
  TypeChangeResult,
} from "@/lib/masterdata/typeSettings";
import { NewPropertyTypeDialog } from "./NewPropertyTypeDialog.client";

const meta = {
  title: "Settings/NewPropertyTypeDialog",
  component: NewPropertyTypeDialog,
  args: {
    opened: true,
    onClose: fn(),
    onLoadChoices: async () => getTypeChoicesMock(),
    onCreate: fn(
      async ({ code }: PropertyTypeSettings): Promise<TypeChangeResult> => ({
        ok: true,
        code,
      }),
    ),
    onCreated: fn(),
  },
} satisfies Meta<typeof NewPropertyTypeDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.type(await screen.findByLabelText(/^Label/), "Color");
    await userEvent.type(screen.getByLabelText(/^Description/), "By eye");
    await userEvent.click(
      screen.getByRole("button", { name: "Create property type" }),
    );
    await expect(args.onCreated).toHaveBeenCalledWith("COLOR");
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
