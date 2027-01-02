import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { MAX_VISIBLE_TAGS, SpaceCard } from "./SpaceCard.server";

const makeTags = (count: number) =>
  Array.from({ length: count }, (_, i) => `tag-${i + 1}`);

const meta = {
  title: "Dashboard/SpaceCard",
  component: SpaceCard,
  argTypes: {
    spaceRights: {
      control: "select",
      options: ["ADMIN", "POWER_USER", "USER", "OBSERVER"],
    },
  },
  args: {
    code: "SPACE_1",
    modificationDate: new Date("2026-02-01T12:00:00Z"),
    modifiedBy: "John Doe",
    numberOfProjects: 10,
    numberOfCollections: 20,
    description:
      "Sample space used to showcase the SpaceCard component: description, tags and metadata.",
    tags: ["tag1", "tag2", "tag3"],
    spaceRights: "POWER_USER",
  },
} satisfies Meta<typeof SpaceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Admin: Story = {
  args: { spaceRights: "ADMIN" },
};

export const Observer: Story = {
  args: { spaceRights: "OBSERVER" },
};

/** Only the required props: no role, no tags, and counts of 0. */
export const Minimal: Story = {
  args: {
    numberOfProjects: undefined,
    numberOfCollections: undefined,
    description: undefined,
    tags: undefined,
    spaceRights: undefined,
  },
  play: async ({ canvas }) => {
    // A guessed role would be wrong for some users.
    await expect(canvas.queryByText("Observer")).toBeNull();
  },
};

/** openBIS created the space itself, so there is no person. */
export const NoPerson: Story = {
  args: { modifiedBy: "" },
};

/** Reproduces issue #601: counts of one read "1 projects / 1 collections". */
export const SingleCounts: Story = {
  args: { numberOfProjects: 1, numberOfCollections: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 project")).toBeVisible();
    await expect(canvas.getByText("1 collection")).toBeVisible();
  },
};

export const LongDescription: Story = {
  args: {
    description:
      "This description is intentionally long to verify that the card clamps it to two lines. ".repeat(
        5,
      ),
  },
};

export const OneTag: Story = {
  args: { tags: makeTags(1) },
};

export const TwoTags: Story = {
  args: { tags: makeTags(2) },
};

/** Two tags more than fit: collapsed into a "+2" pill with a tooltip. */
export const FiveTags: Story = {
  args: { tags: makeTags(5) },
};

/** Long tag names are clipped by the header instead of breaking the card. */
export const LongTagNames: Story = {
  args: {
    tags: [
      "very-long-tag-name-for-overflow-testing",
      "another-rather-long-tag-name",
      "photoluminescence-quantum-yield",
      "hidden-tag",
    ],
  },
};

/** Reproduces issue #37: many tags overflowed the card header. */
export const ManyTags: Story = {
  args: { tags: makeTags(12) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hiddenCount = 12 - MAX_VISIBLE_TAGS;

    await expect(canvas.getByText(`tag-${MAX_VISIBLE_TAGS}`)).toBeVisible();
    await expect(
      canvas.queryByText(`tag-${MAX_VISIBLE_TAGS + 1}`),
    ).not.toBeInTheDocument();
    await expect(
      canvas.getByLabelText(new RegExp(`^${hiddenCount} more tags:`)),
    ).toHaveTextContent(`+${hiddenCount}`);
  },
};
