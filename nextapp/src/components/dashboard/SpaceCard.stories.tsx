import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SpaceCard } from "./SpaceCard.server";

const meta = {
  title: "Dashboard/SpaceCard",
  component: SpaceCard,
  argTypes: {
    spaceRights: {
      control: "select",
      options: ["admin", "power_user", "user", "observer"],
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
    spaceRights: "power_user",
  },
} satisfies Meta<typeof SpaceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Admin: Story = {
  args: { spaceRights: "admin" },
};

export const Observer: Story = {
  args: { spaceRights: "observer" },
};

/** Only the required props: defaults apply for counts, tags and rights. */
export const Minimal: Story = {
  args: {
    numberOfProjects: undefined,
    numberOfCollections: undefined,
    description: undefined,
    tags: undefined,
    spaceRights: undefined,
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

/** Reproduces issue #37: many tags overflow the card header. */
export const ManyTags: Story = {
  args: {
    tags: Array.from({ length: 12 }, (_, i) => `tag-${i + 1}`),
  },
};
