import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect } from "storybook/test";

import { richTextReport } from "@/lib/mocks/mockRichText";
import { RichTextNavigationProvider } from "./RichTextNavigationProvider.client";
import { RichTextView } from "./RichTextView.client";

const meta = {
  title: "Shared/RichText/RichTextNavigationProvider",
  component: RichTextNavigationProvider,
  args: { children: <RichTextView value={richTextReport} /> },
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof RichTextNavigationProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A link to an object opens its page through the router. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("link", { name: /^CdSe/ }));
    await expect(getRouter().push).toHaveBeenCalledWith(
      "/object/20240115093015001-5001",
    );
  },
};
