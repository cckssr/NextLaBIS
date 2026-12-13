import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getBreadcrumbsMock } from "../../lib/breadcrumbs/mockProvider";
import type { Crumb } from "../../lib/breadcrumbs/model";
import { collectionOverviewMock } from "../../lib/mocks/mockCollection";
import { qd_batch_001_objects } from "../../lib/mocks/mockCollectionObjects";
import { spaceOverviewMock } from "../../lib/mocks/mockSpace";
import { entityHref } from "../../lib/utils/entityHref";

import { Breadcrumbs } from "./Breadcrumbs.client";

// Trails come from the same mock provider the entity pages use.
const space = spaceOverviewMock[0].space;
const project = collectionOverviewMock.project;
const collection = collectionOverviewMock.collections[0];
const object = qd_batch_001_objects[0];

const objectTrail = getBreadcrumbsMock("OBJECT", object.permId);

// There are no dataset mocks yet; this crumb only exercises the fifth level.
const DATASET_PERM_ID = "20241210142000000-9001";
const datasetTrail: Crumb[] = [
  ...objectTrail,
  {
    kind: "DATASET",
    id: DATASET_PERM_ID,
    label: DATASET_PERM_ID,
    href: entityHref("DATASET", DATASET_PERM_ID),
  },
];

const meta = {
  title: "Shell/Breadcrumbs",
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
      collection.code,
    ]);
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

/** Deepest level: a dataset below an object. */
export const DatasetLevel: Story = {
  args: { crumbs: datasetTrail },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(4);
    await expect(canvas.getByText(DATASET_PERM_ID)).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
};

/** Unknown entity (or no trail resolved): nothing is rendered. */
export const Empty: Story = {
  args: { crumbs: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("navigation")).toBeNull();
  },
};

/** Long codes on every level: the trail must wrap instead of overflowing. */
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
    })),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
  },
};
