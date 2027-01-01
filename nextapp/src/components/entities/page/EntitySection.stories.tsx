import { Button, Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { EntitySection } from "./EntitySection.server";

const meta = {
  title: "Entities/Page/EntitySection",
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

/** The heading closes and opens the section. */
export const Collapsed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Children (3)" }));
    await expect(canvas.getByText(/QD_B1_002/)).not.toBeVisible();
  },
};

/** Sections that are not a list, such as the properties, have no count. */
export const WithoutCount: Story = {
  args: { id: "properties", title: "Properties", count: undefined },
};

/** The heading stays, so users see that there is nothing. */
export const Empty: Story = {
  args: { count: 0 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Children (0)" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/QD_B1_002/)).toBeNull();
    // Nothing to collapse.
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** A text only if it says more than that there is nothing. */
export const EmptyWithText: Story = {
  args: {
    id: "objects",
    title: "Objects in overview",
    count: 0,
    emptyText:
      "No objects marked “Show in project overview” or without a collection",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^No objects marked/)).toBeVisible();
    await expect(canvas.queryByText(/QD_B1_002/)).toBeNull();
  },
};

/** Without entries, but edit mode can add some, so the content is there. */
export const EmptyButEditable: Story = {
  args: { count: 0, shownEmpty: true, children: "Search field" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Children (0)" }),
    ).toBeVisible();
    await expect(canvas.getByText("Search field")).toBeVisible();
  },
};

/** A failed request must not look like an empty section. */
export const ErrorState: Story = {
  name: "Error",
  args: { count: 0, error: "openBIS did not answer in time." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toBeVisible();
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
