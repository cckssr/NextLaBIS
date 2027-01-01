import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { ActionError } from "./ActionError.client";

const meta = {
  title: "Entities/Actions/ActionError",
  component: ActionError,
  args: {
    failure: {
      error: "Not possible, because QD_BATCH_001 is frozen in openBIS.",
    },
  },
} satisfies Meta<typeof ActionError>;

export default meta;
type Story = StoryObj<typeof meta>;

/** openBIS refused it: the text says everything. */
export const Refused: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(/is frozen/);
    await expect(canvas.queryByText(/Error code/)).toBeNull();
  },
};

/** An error on the server, which only its log explains. */
export const ServerError: Story = {
  args: {
    failure: {
      error:
        "No answer from openBIS. Reload the page to see whether it was done.",
      errorCode: "4f9c02e1",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(/4f9c02e1/);
  },
};

export const NothingWrong: Story = {
  args: { failure: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
};
