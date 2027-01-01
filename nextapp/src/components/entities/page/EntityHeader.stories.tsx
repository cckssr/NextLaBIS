import { Box, Button } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, waitFor } from "storybook/test";

import { clipboardWriteText, stubClipboard } from "@/lib/mocks/clipboardStub";
import {
  datasetContainer,
  datasetLink,
  projectNoLeader,
  sharedObject,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { qdCharCollections } from "@/lib/mocks/mockCollection";
import { qd_batch_001_objects } from "@/lib/mocks/mockCollectionObjects";
import { datasetsMock } from "@/lib/mocks/mockDatasets";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { elnEntry2010Type } from "@/lib/mocks/objectTypes/elnEntry2010";
import { instrumentObjects } from "@/lib/mocks/objectTypes/instruments";
import { EntityHeader } from "./EntityHeader.client";

const [plainObject, partlyFrozenObject] = qd_batch_001_objects;
const [entry] = elnEntry2010Type.objects ?? [];

const meta = {
  title: "Entities/Page/EntityHeader",
  component: EntityHeader,
  args: { entity: entry, name: String(elnEntry2010Type.values.ENTRY1.$NAME) },
} satisfies Meta<typeof EntityHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The name is the title; the code stays visible below and can be copied. */
export const Default: Story = {
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Transient absorption of CdSe QDs, pump 400 nm",
    );
    await expect(canvas.getByRole("img", { name: "Object" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Copy code" }));
    await expect(clipboardWriteText).toHaveBeenCalledWith("ENTRY1");
  },
};

/** The type leads to its page in the settings. */
export const TypeLink: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: entry.type.code }),
    ).toHaveAttribute("href", `/settings/object-types/${entry.type.code}`);
  },
};

/** Without a name, the code is the title and not repeated below. */
export const WithoutName: Story = {
  args: { entity: plainObject, name: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
      "QD_B1_001",
    );
    await expect(canvas.getAllByText("QD_B1_001")).toHaveLength(1);
    await expect(
      canvas.getByRole("button", { name: "Copy code" }),
    ).toBeVisible();
  },
};

/** Frozen for some relations only; the tooltip says which. */
export const PartlyFrozen: Story = {
  args: { entity: partlyFrozenObject, name: null },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByText("Partly frozen"));
    await waitFor(() =>
      expect(screen.getByText("Cannot add or remove datasets.")).toBeVisible(),
    );
  },
};

export const Frozen: Story = {
  args: { entity: projectNoLeader, name: null },
};

/** An object without a space. */
export const SharedObject: Story = {
  args: { entity: sharedObject, name: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Shared")).toBeVisible();
  },
};

/** Spaces and projects have no type, name or tags: only the title. */
export const Space: Story = {
  args: { entity: mockSpaceContents[0].space, name: undefined },
};

/** A tag leads to the other entities that have it. */
export const Collection: Story = {
  args: {
    entity: { ...qdCharCollections[0], tags: ["2024-Q1"] },
    name: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "2024-Q1" })).toHaveAttribute(
      "href",
      "/search?kind=collection&tag=2024-Q1",
    );
  },
};

export const Dataset: Story = {
  args: { entity: datasetsMock[0], name: undefined },
};

/** Groups other datasets instead of holding files. */
export const ContainerDataset: Story = {
  args: { entity: datasetContainer, name: undefined },
};

/** Files outside openBIS. */
export const LinkDataset: Story = {
  args: { entity: datasetLink, name: undefined },
};

/** Long name, code, type and many tags wrap in a narrow page. */
export const LongText: Story = {
  args: {
    entity: {
      ...partlyFrozenObject,
      code: "VERY_LONG_OBJECT_CODE_OF_A_QUANTUM_DOT_SAMPLE_FROM_2024",
      type: { code: "ELECTRON_MICROSCOPE_WITH_ADDITIONAL_DETECTORS" },
      tags: Array.from({ length: 12 }, (_, i) => `measurement-series-${i}`),
    },
    name: instrumentObjects.at(-1)?.name,
  },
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

/** Actions stand at the end of the title; next to a long one they wrap. */
export const Actions: Story = {
  args: {
    entity: plainObject,
    name: "CdSe/ZnS core-shell batch, first series",
    actions: <Button variant="default">More actions</Button>,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "More actions" }),
    ).toBeVisible();
  },
};
