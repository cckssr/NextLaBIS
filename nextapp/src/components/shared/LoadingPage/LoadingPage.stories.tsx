import { Button, Skeleton, Stack } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { LoadingPage } from "./LoadingPage";

const meta = {
  title: "Shared/LoadingPage",
  component: LoadingPage,
  args: {
    children: (
      <Stack align="flex-start">
        <Skeleton height={28} maw={320} />
        <Button>Part of the page</Button>
      </Stack>
    ),
  },
} satisfies Meta<typeof LoadingPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Only the word "Loading" is announced; the button cannot get the focus. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("Loading");
    await userEvent.tab();
    await expect(canvas.getByText("Part of the page")).not.toHaveFocus();
  },
};
