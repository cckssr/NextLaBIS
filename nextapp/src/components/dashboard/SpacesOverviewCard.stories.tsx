import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { spaceDisplayDataMock } from "../../lib/mocks/mockSpaceDisplayData";
import { SpacesOverviewCard } from "./SpacesOverviewCard.server";

const meta = {
  title: "Dashboard/SpacesOverviewCard",
  component: SpacesOverviewCard,
  args: {
    maxSpaceCount: 4,
    spaces: spaceDisplayDataMock,
  },
} satisfies Meta<typeof SpacesOverviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** No spaces: only the card header and subtitle are shown. */
export const Empty: Story = {
  args: { spaces: [] },
};

export const SingleSpace: Story = {
  args: { spaces: spaceDisplayDataMock.slice(0, 1) },
};

/** More spaces than `maxSpaceCount`: the list is cut after the first two. */
export const LimitedToMaxSpaceCount: Story = {
  args: { maxSpaceCount: 2 },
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
      ...spaceDisplayDataMock.slice(1),
    ],
  },
};
