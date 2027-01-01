import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor } from "storybook/test";

import { collectionOldRuns } from "@/lib/mocks/entityShapes/entityShapeCases";
import { getCollectionTypeChoiceMock } from "@/lib/collections/newCollectionProvider";
import { findMockCollection, qdCharProject } from "@/lib/mocks/mockCollection";
import { getDatasetTypeChoiceMock } from "@/lib/datasets/newDatasetProvider";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { getObjectTypeChoiceMock } from "@/lib/objects/newObjectProvider";
import { permId } from "@/lib/mocks/entityBuilders";
import { toPlaceId } from "@/lib/utils/entityHref";
import { EntityTypePicker } from "./EntityTypePicker.client";

const collection = findMockCollection("QD_STABILITY_TEST");

const objectWithDatasets = allMockObjects.find(
  ({ code }) => code === "QD_B1_001",
)!;

const meta = {
  title: "Entities/Create/EntityTypePicker",
  component: EntityTypePicker,
  args: getObjectTypeChoiceMock(toPlaceId(collection)),
} satisfies Meta<typeof EntityTypePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Types the collection has already come first; each type is a link. */
export const InCollection: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Used in QD_STABILITY_TEST" }),
    ).toBeVisible();
    const [, first] = canvas.getAllByRole("link");
    await expect(first).toHaveAttribute(
      "href",
      `/create/object?type=TENSILE_TEST&in=${encodeURIComponent(toPlaceId(collection))}`,
    );
  },
};

/** The type a collection is meant for (`DEFAULT_OBJECT_TYPE`) is first. */
export const DefaultType: Story = {
  args: getObjectTypeChoiceMock(toPlaceId(collectionOldRuns)),
  play: async ({ canvas }) => {
    const [, first] = canvas.getAllByRole("link");
    await expect(first).toHaveTextContent(/^QUANTUM_DOT_SAMPLE.*Default/);
  },
};

/** From the main navigation: the place is chosen later. */
export const NoPlace: Story = {
  args: { ...getObjectTypeChoiceMock(), canCreateSpace: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading", { level: 2 })).toBeNull();
    await expect(canvas.queryByRole("link", { name: /^Back/ })).toBeNull();
    // Other kinds can be created as well.
    await expect(canvas.getByRole("link", { name: "Space" })).toBeVisible();
  },
};

/** Types for a new collection, first those the project has already. */
export const CollectionTypes: Story = {
  args: getCollectionTypeChoiceMock(toPlaceId(qdCharProject)),
  play: async ({ canvas }) => {
    const [, first] = canvas.getAllByRole("link");
    await expect(first).toHaveTextContent(
      /^CHARACTERIZATION_DATA.*4 collections/,
    );
    await expect(first).toHaveAttribute(
      "href",
      `/create/collection?type=CHARACTERIZATION_DATA&in=${encodeURIComponent(toPlaceId(qdCharProject))}`,
    );
  },
};

/**
 * Users who do not know the types search for what they want to write down.
 * Enter opens the only type left.
 */
export const SearchByField: Story = {
  play: async ({ canvas, userEvent }) => {
    const search = canvas.getByRole("searchbox", { name: "Find a type" });
    await userEvent.type(search, "lot number");
    const type = canvas.getByRole("link", { name: /^REFERENCE_SAMPLE/ });
    await expect(type).toHaveTextContent("Has the field “Lot number”");
    await expect(canvas.getByRole("status")).toHaveTextContent("1 type found");

    const open = fn((event: Event) => event.preventDefault());
    type.addEventListener("click", open);
    await userEvent.type(search, "{Enter}");
    await expect(open).toHaveBeenCalledOnce();
  },
};

/** Users who know openBIS search for the code of a property. */
export const SearchByPropertyCode: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole("searchbox"),
      "optical_spectroscopy.technique",
    );
    await expect(
      canvas.getByRole("link", { name: /^OPTICAL_SPECTROSCOPY/ }),
    ).toHaveTextContent("(OPTICAL_SPECTROSCOPY.TECHNIQUE)");
    await expect(canvas.getByRole("status")).toHaveTextContent("1 type found");
  },
};

/** Words of a code are found without the underscores. */
export const SearchByWords: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "dot quantum");
    await expect(
      canvas.getByRole("link", { name: /^QUANTUM_DOT_SAMPLE/ }),
    ).toBeVisible();
  },
};

/** Nothing matches. */
export const NothingFound: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("searchbox"), "zebra");
    await waitFor(() =>
      expect(canvas.getByText(/^No type has “zebra”/)).toBeVisible(),
    );
  },
};

/** One column on a phone. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <Box w={328} data-testid="container">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("container");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};

/** *New child* on the page of an object: the links keep the parent. */
export const ForChild: Story = {
  args: {
    parent: {
      permId: permId("20240115093015001-5001"),
      code: "QD_B1_001",
      name: null,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/It becomes a child of QD_B1_001/),
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Back to QD_B1_001" }),
    ).toBeVisible();
    await expect(
      canvas
        .getByRole("link", { name: /^PRECURSOR_SOLUTION/ })
        .getAttribute("href"),
    ).toContain("parent=20240115093015001-5001");
  },
};

/** For a dataset of an object; no other kind can be created from here. */
export const Dataset: Story = {
  args: getDatasetTypeChoiceMock(toPlaceId(objectWithDatasets))!,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "New dataset" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /^RAW_DATA.*2 datasets/ }),
    ).toHaveAttribute(
      "href",
      `/create/dataset?type=RAW_DATA&in=${encodeURIComponent(toPlaceId(objectWithDatasets))}`,
    );
    await expect(canvas.queryByRole("navigation")).toBeNull();
  },
};
