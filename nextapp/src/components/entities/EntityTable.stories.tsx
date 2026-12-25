import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { collectionOverviewMock } from "../../lib/mocks/mockCollection";
import { qd_batch_001_objects } from "../../lib/mocks/mockCollectionObjects";
import { spaceOverviewMock } from "../../lib/mocks/mockSpace";
import { EntityTable } from "./EntityTable.client";

const meta = {
  title: "Entities/EntityTable",
  component: EntityTable,
  args: { rows: qd_batch_001_objects },
} satisfies Meta<typeof EntityTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The code links to the page of the entity. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("link", { name: "QD_B1_001" }),
    ).toHaveAttribute("href", "/object/20240115093015001-5001");
    await userEvent.type(canvas.getByRole("textbox"), "B1_003");
    await expect(canvas.getAllByRole("link")).toHaveLength(1);
  },
};

export const Collections: Story = {
  args: { rows: collectionOverviewMock.collections },
};

/** Projects have a description, but no type. */
export const Projects: Story = {
  args: { rows: spaceOverviewMock[0].projects },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("columnheader", { name: "Type" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("columnheader", { name: "Description" }),
    ).toBeVisible();
  },
};

export const LongText: Story = {
  args: {
    rows: [
      {
        ...spaceOverviewMock[0].projects[0],
        code: "VERY_LONG_PROJECT_CODE_FOR_QUANTUM_DOT_SAMPLES_FROM_2024",
        description: "A long description of the project. ".repeat(12),
      },
      ...spaceOverviewMock[0].projects.slice(1),
    ],
  },
};
