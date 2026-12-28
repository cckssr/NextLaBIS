import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import { clipboardWriteText, stubClipboard } from "@/lib/mocks/clipboardStub";
import {
  componentObject,
  objectRelationsNotLoaded,
  sharedObject,
} from "@/lib/mocks/entityShapes/entityShapeCases";
import { qd_batch_001_objects } from "@/lib/mocks/mockCollectionObjects";
import { datasetsMock } from "@/lib/mocks/mockDatasets";
import { mockSpaceContents } from "@/lib/mocks/mockSpace";
import { EntityIdentification } from "./EntityIdentification.client";

const meta = {
  title: "Entities/Page/EntityIdentification",
  component: EntityIdentification,
  args: { entity: qd_batch_001_objects[0] },
} satisfies Meta<typeof EntityIdentification>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Times are shown in the display time zone, like TIMESTAMP properties. */
export const Default: Story = {
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByText("Jan 15, 2024, 10:30 AM +01:00"),
    ).toBeVisible();
    await expect(canvas.getByText("by Dr. Smith")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Show history" }),
    ).toHaveAttribute("href", "/object/20240115093015001-5001/history");
    await userEvent.click(canvas.getByRole("button", { name: /^Copy permId/ }));
    await expect(clipboardWriteText).toHaveBeenCalledWith(
      "20240115093015001-5001",
    );
  },
};

/** Date and time follow the display locale. */
export const German: Story = {
  globals: { locale: "de-DE" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("15.01.2024, 10:30 +01:00")).toBeVisible();
  },
};

/**
 * The permId of a space is its code, and nobody is known to have modified it.
 * openBIS keeps no history of spaces.
 */
export const Space: Story = {
  args: { entity: mockSpaceContents[0].space },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("PermId")).toBeNull();
    await expect(canvas.queryByText("Identifier")).toBeNull();
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getAllByText(/^by /)).toHaveLength(1);
  },
};

/**
 * The code of a dataset is its permId; the header shows it. A link leads to
 * what was measured, as it was when the dataset was registered
 * ([#325](https://github.com/cckssr/NextLaBIS/issues/325)).
 */
export const Dataset: Story = {
  args: { entity: datasetsMock[0] },
  play: async ({ canvas }) => {
    const { object, registrationDate } = datasetsMock[0];
    await expect(
      canvas.getByRole("link", { name: "Show object at that time" }),
    ).toHaveAttribute(
      "href",
      `/object/${object?.permId}/history/${registrationDate.getTime()}`,
    );
  },
};

/** A component carries its container in the identifier. */
export const Component: Story = { args: { entity: componentObject } };

/** The server itself registered it; it has no name, only a user id. */
export const RegisteredBySystem: Story = { args: { entity: sharedObject } };

/** Who registered and modified it was not loaded. */
export const WithoutPersons: Story = {
  args: { entity: objectRelationsNotLoaded },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/^by /)).toBeNull();
  },
};

/** Collapsed at first on a phone. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Identification" });
    await waitFor(() =>
      expect(toggle).toHaveAttribute("aria-expanded", "false"),
    );
    await expect(canvas.getByText("PermId")).not.toBeVisible();
    await userEvent.click(toggle);
    await expect(canvas.getByText("PermId")).toBeVisible();
  },
};

/** Long identifiers wrap in a narrow page. */
export const NarrowContainer: Story = {
  args: {
    entity: {
      ...qd_batch_001_objects[0],
      identifier:
        "/LAB/QUANTUM_DOTS_LONG_TERM_STABILITY_STUDY_2026/PRECURSOR_SOLUTION_WITH_A_VERY_LONG_CODE_021",
    },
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
