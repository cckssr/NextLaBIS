import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { findMockCollection, qdCharProject } from "@/lib/mocks/mockCollection";
import { objectDetailMock } from "@/lib/mocks/mockObjectDetail";
import { NewEntityButton } from "./NewEntityButton.client";

const collection = findMockCollection("QD_BATCH_001");

const meta = {
  title: "Entities/Create/NewEntityButton",
  component: NewEntityButton,
  args: { kind: "OBJECT" },
} satisfies Meta<typeof NewEntityButton>;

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

/** On the page of a project. */
export const Collection: Story = {
  args: { kind: "COLLECTION", placeId: qdCharProject.permId },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New collection" }),
    ).toHaveAttribute("href", `/create/collection?in=${qdCharProject.permId}`);
  },
};

/** On the page of a space. */
export const Project: Story = {
  args: { kind: "PROJECT", placeId: "SPACE_ONE" as OpenbisPermId },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New project" }),
    ).toHaveAttribute("href", "/create/project?in=SPACE_ONE");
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
