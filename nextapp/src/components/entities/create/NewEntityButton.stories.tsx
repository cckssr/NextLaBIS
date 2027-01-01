import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { findMockCollection, qdCharProject } from "@/lib/mocks/mockCollection";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { toPlaceId } from "@/lib/utils/entityHref";
import { NewEntityButton } from "./NewEntityButton.client";

const collection = findMockCollection("QD_BATCH_001");
const [qdObject] = allMockObjects;

const meta = {
  title: "Entities/Create/NewEntityButton",
  component: NewEntityButton,
  args: { kind: "OBJECT" },
} satisfies Meta<typeof NewEntityButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On the page of a project or collection: the place is chosen already. */
export const InPlace: Story = {
  args: { place: collection },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New object" }),
    ).toHaveAttribute(
      "href",
      `/create/object?in=${encodeURIComponent(toPlaceId(collection))}`,
    );
  },
};

/** On the page of a project. */
export const Collection: Story = {
  args: { kind: "COLLECTION", place: qdCharProject },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New collection" }),
    ).toHaveAttribute(
      "href",
      `/create/collection?in=${encodeURIComponent(toPlaceId(qdCharProject))}`,
    );
  },
};

/** On the page of an object or a collection. */
export const Dataset: Story = {
  args: { kind: "DATASET", place: qdObject },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New dataset" }),
    ).toHaveAttribute(
      "href",
      `/create/dataset?in=${encodeURIComponent(toPlaceId(qdObject))}`,
    );
  },
};

/** On the page of a space. */
export const Project: Story = {
  args: {
    kind: "PROJECT",
    place: { kind: "SPACE", permId: "SPACE_ONE" as OpenbisPermId },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "New project" }),
    ).toHaveAttribute("href", "/create/project?in=%2Fspace%2FSPACE_ONE");
  },
};
