import { useState } from "react";
import { Button, Stack } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { usePathname } from "@storybook/nextjs-vite/navigation.mock";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { collectionOverviewMock } from "../../lib/mocks/mockCollection";
import { qd_batch_001_objects } from "../../lib/mocks/mockCollectionObjects";
import { projectOverviewMock } from "../../lib/mocks/mockProject";

import { Breadcrumbs } from "./Breadcrumbs.client";

// Entity codes come from the shared mocks so Storybook matches the app data.
const SPACE = projectOverviewMock.space.code;
const PROJECT = projectOverviewMock.projects[0].code;
const COLLECTION = collectionOverviewMock.collections[0].code;
const OBJECT = qd_batch_001_objects[0].code;
// There are no dataset mocks yet; this code only exercises the fifth level.
const DATASET = "20241210142000000-9001";

const spacePath = `/spaces/${SPACE}`;
const projectPath = `${spacePath}/projects/${PROJECT}`;
const collectionPath = `${projectPath}/collections/${COLLECTION}`;
const objectPath = `${collectionPath}/objects/${OBJECT}`;
const datasetPath = `${objectPath}/datasets/${DATASET}`;

/** Story parameters that make `usePathname()` return the given path. */
function atPath(pathname: string) {
  return { nextjs: { navigation: { pathname } } };
}

/** Asserts that the component rendered nothing for the current path. */
async function expectNoTrail(canvasElement: HTMLElement) {
  await expect(within(canvasElement).queryByRole("link")).toBeNull();
}

/** Asserts the rendered crumb labels, in order. */
async function expectTrail(canvasElement: HTMLElement, labels: string[]) {
  const links = await within(canvasElement).findAllByRole("link");
  await expect(links.map((link) => link.textContent)).toEqual(labels);
}

const meta = {
  title: "Shell/Breadcrumbs",
  component: Breadcrumbs,
  parameters: {
    nextjs: { appDirectory: true },
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Root path: not a /spaces route, so no trail is rendered. */
export const Root: Story = {
  parameters: atPath("/"),
  play: async ({ canvasElement }) => expectNoTrail(canvasElement),
};

/** Non-entity pages such as the dashboard render no trail. */
export const Dashboard: Story = {
  parameters: atPath("/dashboard"),
  play: async ({ canvasElement }) => expectNoTrail(canvasElement),
};

/**
 * The current entity routes (`/space/[spaceCode]`, `/project/[permId]`, ...)
 * use a singular segment, which the parser does not recognise, so the app
 * shows no breadcrumbs there today.
 */
export const SingularEntityRoute: Story = {
  parameters: atPath(`/space/${SPACE}`),
  play: async ({ canvasElement }) => expectNoTrail(canvasElement),
};

/** `/spaces` without a space code renders no trail. */
export const SpacesWithoutCode: Story = {
  parameters: atPath("/spaces"),
  play: async ({ canvasElement }) => expectNoTrail(canvasElement),
};

export const SpaceLevel: Story = {
  parameters: atPath(spacePath),
  play: async ({ canvasElement }) => expectTrail(canvasElement, [SPACE]),
};

export const ProjectLevel: Story = {
  parameters: atPath(projectPath),
  play: async ({ canvasElement }) =>
    expectTrail(canvasElement, [SPACE, PROJECT]),
};

export const CollectionLevel: Story = {
  parameters: atPath(collectionPath),
  play: async ({ canvasElement }) =>
    expectTrail(canvasElement, [SPACE, PROJECT, COLLECTION]),
};

/** Full space / project / collection / object trail. */
export const ObjectLevel: Story = {
  parameters: atPath(objectPath),
  play: async ({ canvasElement }) =>
    expectTrail(canvasElement, [SPACE, PROJECT, COLLECTION, OBJECT]),
};

/** Deepest supported level: a dataset below an object. */
export const DatasetLevel: Story = {
  parameters: atPath(datasetPath),
  play: async ({ canvasElement }) =>
    expectTrail(canvasElement, [SPACE, PROJECT, COLLECTION, OBJECT, DATASET]),
};

/**
 * A level is only shown when all of its parents are in the path: a collection
 * without a project is dropped, and so is everything below it.
 */
export const MissingParentLevel: Story = {
  parameters: atPath(
    `${spacePath}/collections/${COLLECTION}/objects/${OBJECT}`,
  ),
  play: async ({ canvasElement }) => expectTrail(canvasElement, [SPACE]),
};

/** Long codes on every level: the trail must wrap instead of overflowing. */
export const LongSegments: Story = {
  parameters: atPath(
    [
      "/spaces/QUANTUM_MECHANICS_AND_OPTICS_RESEARCH_FACILITY_SPACE",
      "projects/OPTICAL_AND_ELECTRONIC_CHARACTERIZATION_OF_QUANTUM_DOTS_2024",
      "collections/CDSE_CORE_SHELL_SYNTHESIS_BATCH_WITH_EXTENDED_NAME_001",
      "objects/QD_SAMPLE_WITH_AN_UNUSUALLY_LONG_IDENTIFIER_FOR_TESTING_0001",
    ].join("/"),
  ),
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
};

/** Switches `usePathname()` between paths to simulate client navigation. */
function NavigationHarness({ paths }: { paths: string[] }) {
  const [index, setIndex] = useState(0);

  const navigate = () => {
    const next = (index + 1) % paths.length;
    usePathname.mockReturnValue(paths[next]);
    setIndex(next);
  };

  return (
    <Stack align="flex-start">
      <Button size="xs" variant="default" onClick={navigate}>
        Navigate
      </Button>
      <Breadcrumbs />
    </Stack>
  );
}

const navigationPaths = [projectPath, objectPath];

/**
 * After a navigation the previous trail is shown as "previous → current" for
 * 1.6 s, then only the current trail remains. Click "Navigate" to replay.
 */
export const NavigationTransition: Story = {
  beforeEach: () => {
    usePathname.mockReturnValue(navigationPaths[0]);
  },
  render: () => <NavigationHarness paths={navigationPaths} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectTrail(canvasElement, [SPACE, PROJECT]);

    await userEvent.click(canvas.getByRole("button", { name: "Navigate" }));
    await expect(await canvas.findByText("→")).toBeVisible();
    await expectTrail(canvasElement, [
      SPACE,
      PROJECT,
      SPACE,
      PROJECT,
      COLLECTION,
      OBJECT,
    ]);

    await waitFor(() => expect(canvas.queryByText("→")).toBeNull(), {
      timeout: 3000,
    });
    await expectTrail(canvasElement, [SPACE, PROJECT, COLLECTION, OBJECT]);
  },
};
