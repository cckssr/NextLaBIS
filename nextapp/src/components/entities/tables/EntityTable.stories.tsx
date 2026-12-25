import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { qdCharCollections } from "../../../lib/mocks/mockCollection";
import { qd_batch_001_objects } from "../../../lib/mocks/mockCollectionObjects";
import { objectWithoutCollection } from "../../../lib/mocks/entityShapes/entityShapeCases";
import { allMockDatasets } from "../../../lib/mocks/mockEntities";
import { withMockName } from "../../../lib/mocks/mockEntityProperties";
import { elnEntry2010Type } from "../../../lib/mocks/objectTypes/elnEntry2010";
import { mockSpaceContents } from "../../../lib/mocks/mockSpace";
import { EntityTable } from "./EntityTable.client";

const { projects } = mockSpaceContents[0];

const meta = {
  title: "Entities/Tables/EntityTable",
  component: EntityTable,
  args: { rows: qd_batch_001_objects.map(withMockName) },
} satisfies Meta<typeof EntityTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Code and name link to the page of the entity. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "QD_B1_001" }),
    ).toHaveAttribute("href", "/object/20240115093015001-5001");
    // An empty name is no link.
    for (const link of canvas.getAllByRole("link")) {
      await expect(link).not.toHaveTextContent(/^$/);
    }
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** A list with objects of several collections says which one each is in. */
export const WithCollection: Story = {
  args: {
    rows: [objectWithoutCollection, ...(elnEntry2010Type.objects ?? [])].map(
      withMockName,
    ),
    ownerColumns: ["collection"],
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("link", { name: "QD_ARCHIVED_DATA" })[0],
    ).toHaveAttribute("href", "/collection/20240605142820890-4512");
    // An object without collection has only the link to its own page.
    const row = canvas
      .getByRole("link", { name: "QD_LOOSE_001" })
      .closest("tr");
    await expect(row?.querySelectorAll("a")).toHaveLength(1);
  },
};

/** More than ten rows can be searched. Entities without a name stay empty. */
export const Collections: Story = {
  args: { rows: qdCharCollections.map(withMockName) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "core-shell");
    const links = canvas.getAllByRole("link");
    await expect(links).toHaveLength(2);
    await expect(links[0]).toHaveTextContent("QD_BATCH_001");
    await expect(links[1]).toHaveTextContent(/core-shell/i);
    await expect(links[1]).toHaveAttribute(
      "href",
      links[0].getAttribute("href"),
    );
  },
};

/** Projects have a description, but no type and no name. */
export const Projects: Story = {
  args: { rows: projects },
  play: async ({ canvas }) => {
    const headers = canvas
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    await expect(headers).toEqual(["Code", "Description", "Last modified"]);
  },
};

/** Days are written in the display locale, but sorted as dates. */
export const SortedByDate: Story = {
  args: { rows: projects },
  globals: { locale: "de-DE" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Last modified" }),
    );
    const days = canvas
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.lastElementChild?.textContent);
    await expect(days[0]).toBe("08.12.2024");
    await expect(days.at(-1)).toBe("15.12.2024");
  },
};

/** Datasets of a collection link to the object they belong to, if any. */
export const Datasets: Story = {
  args: { rows: allMockDatasets.map(withMockName), ownerColumns: ["object"] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("link", { name: "QD_B1_001" })[0],
    ).toHaveAttribute("href", "/object/20240115093015001-5001");
    // A dataset of the collection itself has only the link to its own page.
    const row = canvas
      .getByRole("link", { name: "20240117143000003-6103" })
      .closest("tr");
    await expect(row?.querySelectorAll("a")).toHaveLength(1);
  },
};

export const LongText: Story = {
  args: {
    rows: [
      {
        ...projects[0],
        code: "VERY_LONG_PROJECT_CODE_FOR_QUANTUM_DOT_SAMPLES_FROM_2024",
        description: "A long description of the project. ".repeat(12),
      },
      ...projects.slice(1),
    ],
  },
};
