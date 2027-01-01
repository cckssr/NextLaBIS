import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import {
  objectWithoutCollection,
  sharedObject,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { qdCharCollections, qdCharProject } from "@/lib/mocks/mockCollection";
import { qd_batch_001_objects } from "@/lib/mocks/mockCollectionObjects";
import { withMockName } from "@/lib/mocks/mockEntityProperties";
import { datasetsMock } from "@/lib/mocks/mockDatasets";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";

import { Breadcrumbs } from "./Breadcrumbs.client";

// Trails come from the same mock provider the entity pages use.
const space = mockSpaceContents[0].space;
const project = qdCharProject;
const collection = qdCharCollections[0];
const object = qd_batch_001_objects[0];

const objectTrail = getBreadcrumbsMock("OBJECT", object.permId);

const dataset = datasetsMock[0];
const datasetTrail = getBreadcrumbsMock("DATASET", dataset.permId);

const meta = {
  title: "Entities/Page/Breadcrumbs",
  component: Breadcrumbs,
  parameters: {
    nextjs: { appDirectory: true },
  },
  args: {
    crumbs: objectTrail,
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Full Space → Project → Collection → Object trail. Every parent links to its
 * singular entity route (#597); the object is the current page.
 */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeVisible();
    const links = canvas.getAllByRole("link");
    await expect(links.map((link) => link.textContent)).toEqual([
      space.code,
      project.code,
      withMockName(collection).name,
    ]);
    // The name is shown, the code is in the tooltip.
    await expect(links[2]).toHaveAttribute(
      "title",
      `${withMockName(collection).name} (${collection.code})`,
    );
    await expect(links.map((link) => link.getAttribute("href"))).toEqual([
      `/space/${space.code}`,
      `/project/${project.permId}`,
      `/collection/${collection.permId}`,
    ]);
    await expect(canvas.getByText(object.code)).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
};

/** Space page: a single level, the current page, without a link. */
export const SpaceLevel: Story = {
  args: { crumbs: getBreadcrumbsMock("SPACE", space.code) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText(space.code)).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
};

export const ProjectLevel: Story = {
  args: { crumbs: getBreadcrumbsMock("PROJECT", project.permId) },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(1);
  },
};

export const CollectionLevel: Story = {
  args: { crumbs: getBreadcrumbsMock("COLLECTION", collection.permId) },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};

/** An object directly in a project: the collection level is left out. */
export const ObjectWithoutCollection: Story = {
  args: {
    crumbs: getBreadcrumbsMock("OBJECT", objectWithoutCollection.permId),
  },
  play: async ({ canvas }) => {
    const links = canvas.getAllByRole("link");
    await expect(links.map((link) => link.textContent)).toEqual([
      space.code,
      project.code,
    ]);
  },
};

/** A shared object has no space, so nothing is above it. */
export const SharedObject: Story = {
  args: { crumbs: getBreadcrumbsMock("OBJECT", sharedObject.permId) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText(sharedObject.code)).toBeVisible();
  },
};

/** Deepest level: a dataset below an object. */
export const DatasetLevel: Story = {
  args: { crumbs: datasetTrail },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(4);
    await expect(
      canvas.getByText(withMockName(dataset).name ?? dataset.code),
    ).toHaveAttribute("aria-current", "page");
  },
};

/** Unknown entity (or no trail resolved): nothing is rendered. */
export const Empty: Story = {
  args: { crumbs: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("navigation")).toBeNull();
  },
};

/** Long names end with "…", so the trail stays in one line. */
export const LongSegments: Story = {
  args: {
    crumbs: [
      "QUANTUM_MECHANICS_AND_OPTICS_RESEARCH_FACILITY_SPACE",
      "OPTICAL_AND_ELECTRONIC_CHARACTERIZATION_OF_QUANTUM_DOTS_2024",
      "CDSE_CORE_SHELL_SYNTHESIS_BATCH_WITH_EXTENDED_NAME_001",
      "QD_SAMPLE_WITH_AN_UNUSUALLY_LONG_IDENTIFIER_FOR_TESTING_0001",
    ].map((label, i) => ({
      ...objectTrail[i],
      label,
      code: label,
    })),
  },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(nav.getBoundingClientRect().height).toBeLessThan(30);
  },
};

/**
 * On a phone, only what fits stays. The levels above are in the menu at the
 * start, from the space down.
 */
export const Collapsed: Story = {
  args: { crumbs: datasetTrail },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    const name = withMockName(dataset).name ?? dataset.code;
    // The first frames measure the trail and replace the button, which a click
    // of the test can hit.
    await waitFor(async () => {
      if (!screen.queryByRole("menu")) {
        await userEvent.click(
          canvas.getByRole("button", { name: "Show levels above" }),
        );
      }
      await expect(screen.getByRole("menu")).toBeVisible();
    });
    await expect(canvas.getByText(name)).toBeVisible();
    const items = screen.getAllByRole("menuitem");
    await expect(items[0]).toHaveTextContent(space.code);
    await expect(items[0]).toHaveAttribute("href", `/space/${space.code}`);
  },
};

/** Even the page alone is too long: its name is cut, the menu stays. */
export const CollapsedLongSegments: Story = {
  args: LongSegments.args,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, args }) => {
    await expect(
      await canvas.findByRole("button", { name: "Show levels above" }),
    ).toBeVisible();
    await expect(
      canvas.getByText(args.crumbs[args.crumbs.length - 1].label),
    ).toBeVisible();
  },
};
