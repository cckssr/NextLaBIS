import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { spaceDisplayDataMock } from "@/lib/mocks/mockSpaceDisplayData";
import { SpacesOverviewCard } from "./SpacesOverviewCard.server";

const meta = {
  title: "Dashboard/SpacesOverviewCard",
  component: SpacesOverviewCard,
  args: {
    spaces: spaceDisplayDataMock.slice(0, 4),
    total: 4,
  },
} satisfies Meta<typeof SpacesOverviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** No spaces: only the card header and subtitle are shown. */
export const Empty: Story = {
  args: { spaces: [], total: 0 },
};

export const SingleSpace: Story = {
  args: { spaces: spaceDisplayDataMock.slice(0, 1), total: 1 },
};

/** There are more spaces than the dashboard starts with. */
export const MoreSpaces: Story = {
  args: { total: 23 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Show all 23 spaces" }),
    ).toHaveAttribute("href", "/dashboard?spaces=all");
  },
};

/** All of them, after a click on the link. */
export const AllSpaces: Story = {
  args: {
    spaces: spaceDisplayDataMock,
    total: spaceDisplayDataMock.length,
    canCollapse: true,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Show fewer spaces" }),
    ).toHaveAttribute("href", "/dashboard");
  },
};

/** Long description and many tags inside the overview card. */
export const LongContent: Story = {
  args: {
    spaces: [
      {
        ...spaceDisplayDataMock[0],
        description:
          "This description is intentionally long to verify that the space card clamps it inside the overview card. ".repeat(
            5,
          ),
        tags: Array.from({ length: 12 }, (_, i) => `tag-${i + 1}`),
      },
      ...spaceDisplayDataMock.slice(1, 4),
    ],
  },
};
