import { Box, Button, Stack, Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor } from "storybook/test";

import { qd_batch_001_objects } from "../../../lib/mocks/mockCollectionObjects";
import { mockSpaceContents } from "../../../lib/mocks/mockSpace";
import { EntityStickyHeader } from "./EntityStickyHeader.client";

const meta = {
  title: "Entities/Page/EntityStickyHeader",
  component: EntityStickyHeader,
  // Each story scrolls its own window.
  parameters: { docs: { story: { inline: false, height: "300px" } } },
  args: {
    entity: qd_batch_001_objects[0],
    actions: (
      <Button variant="default" size="xs">
        Edit
      </Button>
    ),
  },
  render: (args) => (
    <Stack>
      <Text data-testid="header">Header of the page</Text>
      <EntityStickyHeader {...args} />
      <Text data-testid="content">Content of the page</Text>
      <Box h={2000} />
    </Stack>
  ),
  beforeEach: () => () => window.scrollTo(0, 0),
} satisfies Meta<typeof EntityStickyHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shown after scrolling past the header; the button leads back. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByText("QD_B1_001")).toBeNull();
    window.scrollTo(0, 600);
    await waitFor(() => expect(canvas.getByText("QD_B1_001")).toBeVisible());
    await expect(
      canvas.getByTestId("entity-sticky-header").getBoundingClientRect().top,
    ).toBe(0);
    await userEvent.click(canvas.getByRole("button", { name: "Back to top" }));
    await waitFor(() => expect(canvas.queryByText("QD_B1_001")).toBeNull());
    await expect(window.scrollY).toBeLessThan(100);
    window.scrollTo({ top: 600, behavior: "instant" });
  },
};

/** At the top of the page nothing shows, and no space is left for it. */
export const AtTheTop: Story = {
  play: async ({ canvas }) => {
    const header = canvas.getByTestId("header").getBoundingClientRect();
    const content = canvas.getByTestId("content").getBoundingClientRect();
    await expect(content.top - header.bottom).toBe(16);
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** One line, whatever the name is. */
export const LongName: Story = {
  args: {
    name: "Transient absorption of CdSe quantum dots with a ZnS shell, pump 400 nm, probe 450 to 700 nm, 4 °C",
  },
  decorators: [
    (Story) => (
      <Box maw={360}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    window.scrollTo(0, 600);
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible(),
    );
    const bar = canvas.getByTestId("entity-sticky-header");
    await expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth);
    await expect(bar.offsetHeight).toBe(44);
  },
};

/** Spaces and projects have nothing to edit. */
export const WithoutActions: Story = {
  args: { entity: mockSpaceContents[0].space, actions: undefined },
  play: async ({ canvas }) => {
    window.scrollTo(0, 600);
    await waitFor(() => expect(canvas.getByText("SPACE_ONE")).toBeVisible());
  },
};
