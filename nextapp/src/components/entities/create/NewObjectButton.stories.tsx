import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { findMockCollection } from "@/lib/mocks/mockCollection";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { NewObjectButton } from "./NewObjectButton.client";

const collection = findMockCollection("QD_BATCH_001");

const meta = {
  title: "Entities/Create/NewObjectButton",
  component: NewObjectButton,
} satisfies Meta<typeof NewObjectButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On the page of a project or collection: the place is chosen already. */
export const InPlace: Story = {
  args: { placeId: collection.permId },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New object" }),
    ).toHaveAttribute("href", `/create/object?in=${collection.permId}`);
  },
};

/** On the page of an object. */
export const Duplicate: Story = {
  args: { sourceId: objectDetailMock.permId },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Duplicate" }),
    ).toHaveAttribute("href", `/create/object?from=${objectDetailMock.permId}`);
  },
};
