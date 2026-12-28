import { Box, Group } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Fragment } from "react";
import { expect, waitFor } from "storybook/test";

import { EntityPageNav } from "./EntityPageNav.client";

const meta = {
  title: "Entities/Page/EntityPageNav",
  component: EntityPageNav,
  args: {
    items: [
      { id: "nav-parents", title: "Parents", count: 2 },
      { id: "nav-children", title: "Children", count: 0 },
      { id: "nav-datasets", title: "Datasets", count: 14 },
    ],
  },
  // The component reads the headings from the page.
  render: (args) => (
    <Group align="flex-start" wrap="nowrap" gap="xl">
      <Box w={200} pos="sticky" top={0} style={{ flexShrink: 0 }}>
        <EntityPageNav {...args} />
      </Box>
      <div>
        {args.items.map((item) => (
          <Fragment key={item.id}>
            <h2 id={item.id}>
              {item.title}
              {item.count !== undefined && ` (${item.count})`}
            </h2>
            {item.children?.map(({ id, title }) => (
              <h3 key={id} id={id}>
                {title}
              </h3>
            ))}
          </Fragment>
        ))}
      </div>
    </Group>
  ),
} satisfies Meta<typeof EntityPageNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Datasets (14)" }),
    ).toHaveAttribute("href", "#nav-datasets");
  },
};

export const DefaultDark: Story = { ...Default, globals: { theme: "dark" } };

/** The headings of the property form are a second level. */
export const Nested: Story = {
  args: {
    items: [
      {
        id: "nested-properties",
        title: "Properties",
        children: [
          { id: "nested-properties-Synthesis", title: "Synthesis" },
          { id: "nested-properties-Optical", title: "Optical properties" },
        ],
      },
      { id: "nested-datasets", title: "Datasets", count: 14 },
    ],
  },
  play: async ({ canvas }) => {
    const paddingOf = (name: string) =>
      parseFloat(
        getComputedStyle(canvas.getByRole("link", { name })).paddingInlineStart,
      );
    await expect(paddingOf("Synthesis")).toBeGreaterThan(
      paddingOf("Properties"),
    );
  },
};

export const LongTitles: Story = {
  args: {
    items: [
      {
        id: "long-properties",
        title: "Properties",
        children: [
          {
            id: "long-properties-a",
            title:
              "Temperature-dependent photoluminescence measurement conditions",
          },
          {
            id: "long-properties-b",
            title: "Donaudampfschifffahrtsgesellschaftskapitänskajüte",
          },
        ],
      },
    ],
  },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation");
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
  },
};

/** The section at the top of the window is marked. */
export const MarksCurrentSection: Story = {
  render: ({ items }) => (
    <Group align="flex-start" wrap="nowrap" gap="xl">
      <Box w={200} pos="sticky" top={0} style={{ flexShrink: 0 }}>
        <EntityPageNav items={items} />
      </Box>
      <div>
        {items.map(({ id, title }) => (
          <Box key={id} h={900}>
            <h2 id={id}>{title}</h2>
          </Box>
        ))}
      </div>
    </Group>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /^Children/ });
    canvas.getByRole("heading", { name: "Children" }).scrollIntoView();
    await waitFor(() =>
      expect(link).toHaveAttribute("aria-current", "location"),
    );
    await expect(
      canvas.getByRole("link", { name: /^Parents/ }),
    ).not.toHaveAttribute("aria-current");
    window.scrollTo(0, 0);
  },
};

/**
 * While a page streams in, there can be a hidden copy of it for a moment. Its
 * headings get no links of their own.
 */
export const HiddenCopyOfPage: Story = {
  render: (args) => (
    <>
      <EntityPageNav {...args} />
      {[false, true].map((hidden) => (
        <div key={String(hidden)} hidden={hidden}>
          {args.items.map(({ id, title }) => (
            <h2 key={id} id={id}>
              {title}
            </h2>
          ))}
        </div>
      ))}
    </>
  ),
  // The ids are there twice, which is what the story is about.
  parameters: { a11y: { test: "off" } },
  play: async ({ args, canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(args.items.length);
  },
};
