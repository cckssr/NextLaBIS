import { Button, Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { EntitySection } from "./EntitySection.server";

const meta = {
  title: "Entities/EntitySection",
  component: EntitySection,
  args: {
    id: "children",
    title: "Children",
    count: 3,
    children: <Text>QD_B1_002, QD_B1_003, QD_B1_004</Text>,
  },
} satisfies Meta<typeof EntitySection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Children (3)" }),
    ).toBeVisible();
  },
};

/** Sections that are not a list, such as the properties, have no count. */
export const WithoutCount: Story = {
  args: { id: "properties", title: "Properties", count: undefined },
};

/** The section stays visible, so users see that there is nothing. */
export const Empty: Story = {
  args: { count: 0, emptyText: "No children" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No children")).toBeVisible();
    await expect(canvas.queryByText(/QD_B1_002/)).toBeNull();
  },
};

/** A failed request must not look like an empty section. */
export const ErrorState: Story = {
  name: "Error",
  args: { count: 0, error: "openBIS did not answer in time." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toBeVisible();
    await expect(canvas.queryByText("None")).toBeNull();
    await expect(canvas.getByRole("heading")).toHaveTextContent(/^Children$/);
  },
};

/** Actions stand in the row of the heading. */
export const WithActions: Story = {
  args: {
    title: "Properties",
    count: undefined,
    actions: <Button variant="default">Edit</Button>,
  },
};
