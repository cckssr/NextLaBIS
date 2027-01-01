import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box, Stack } from "@mantine/core";
import { expect } from "storybook/test";

import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import { ObjectSummary } from "./ObjectSummary";
import { PickedOption } from "./PickedOption";
import { TermOption } from "./VocabularyPropertyField.client";

const [object, otherObject] = allMockReferenceObjects;

const meta = {
  title: "Properties/Building blocks/PickedOption",
  component: PickedOption,
  args: { picked: true, children: <ObjectSummary object={object} /> },
  decorators: [
    (Story) => (
      <Box maw={360}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof PickedOption>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The value is in the field already. */
export const Picked: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
  },
};

export const NotPicked: Story = {
  args: { picked: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeNull();
  },
};

/** Options with and without a mark are aligned. */
export const List: Story = {
  render: () => (
    <Stack gap="sm">
      <PickedOption picked>
        <ObjectSummary object={object} />
      </PickedOption>
      <PickedOption picked={false}>
        <ObjectSummary object={otherObject} />
      </PickedOption>
      <PickedOption picked>
        <TermOption
          label="Photomultiplier tube with extended red sensitivity, cooled"
          term={{ code: "PMT", label: "PMT", official: false }}
        />
      </PickedOption>
    </Stack>
  ),
};

/** A `Select` does not tell screen readers which options are picked. */
export const Announced: Story = {
  args: { announce: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(", selected")).toBeInTheDocument();
  },
};
