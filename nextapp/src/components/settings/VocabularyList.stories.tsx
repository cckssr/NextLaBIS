import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { getVocabulariesMock } from "@/lib/masterdata/mockProvider";
import { VocabularyList } from "./VocabularyList.client";

const withQuery = (query: Record<string, string>) => ({
  nextjs: { appDirectory: true, navigation: { query } },
});

const meta = {
  title: "Settings/VocabularyList",
  component: VocabularyList,
  parameters: withQuery({}),
  args: {
    vocabularies: getVocabulariesMock(),
    onCreate: fn(async ({ code }) => ({ ok: true as const, code })),
  },
} satisfies Meta<typeof VocabularyList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "New vocabulary" }),
    ).toBeNull();
  },
};

export const Administrator: Story = {
  args: { canManage: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "New vocabulary" }),
    );
    const code = await screen.findByLabelText(/^Code/);
    await waitFor(() => expect(code).toBeVisible());
  },
};

/** What an administrator can tidy up. */
export const Unused: Story = {
  parameters: withQuery({ show: "unused" }),
  args: {
    vocabularies: [
      { code: "OLD", termCount: 3, isInternal: false, usageCount: 0 },
      { code: "USED", termCount: 3, isInternal: false, usageCount: 2 },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 vocabulary")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "OLD" })).toBeVisible();
  },
};

export const Empty: Story = { args: { vocabularies: [] } };

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
