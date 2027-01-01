import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { EntityPageSkeleton } from "./EntityPageSkeleton.server";

const meta = {
  title: "Entities/Page/EntityPageSkeleton",
  component: EntityPageSkeleton,
  args: { kind: "OBJECT" },
} satisfies Meta<typeof EntityPageSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ObjectPage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("Loading");
  },
};

export const SpacePage: Story = { args: { kind: "SPACE" } };

export const ProjectPage: Story = { args: { kind: "PROJECT" } };

export const CollectionPage: Story = { args: { kind: "COLLECTION" } };

export const DatasetPage: Story = { args: { kind: "DATASET" } };

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1" } },
};
