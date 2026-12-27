import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Box } from "@mantine/core";
import { expect } from "storybook/test";

import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import { ObjectSummary } from "./ObjectSummary";

const object = allMockReferenceObjects.find(({ name }) => name)!;

const meta = {
  title: "Properties/Building blocks/ObjectSummary",
  component: ObjectSummary,
  args: { object },
} satisfies Meta<typeof ObjectSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** As an option of a picker. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(object.identifier)).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

/** As a value for reading. */
export const Linked: Story = {
  args: { link: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: object.code }),
    ).toHaveAttribute("href", `/object/${object.permId}`);
  },
};

/** In a list with objects of several types. */
export const WithType: Story = {
  args: { withType: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(`${object.objectTypeCode} · ${object.identifier}`),
    ).toBeVisible();
  },
};

/** Many objects have no name. */
export const WithoutName: Story = {
  args: { object: { ...object, name: undefined } },
};

export const LongText: Story = {
  args: {
    withType: true,
    link: true,
    object: {
      ...object,
      code: "VERY_LONG_OBJECT_CODE_WITHOUT_A_PLACE_TO_BREAK_THE_LINE_0001",
      name: "Zinc oleate stock solution in octadecene, second flask of March",
    },
  },
  decorators: [
    (Story) => (
      <Box w={240}>
        <Story />
      </Box>
    ),
  ],
};
