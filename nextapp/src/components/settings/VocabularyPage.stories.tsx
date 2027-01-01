import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getVocabularyMock } from "@/lib/masterdata/mockProvider";
import type { VocabularyDetails } from "@/lib/masterdata/vocabulary";
import { VocabularyPage } from "./VocabularyPage.client";

const solvents = getVocabularyMock("QUANTUM_DOT_SAMPLE_STORAGE_SOLVENT")!;

const vocabulary: VocabularyDetails = {
  code: "HAZARDS",
  description: "Hazard statements of the GHS",
  urlTemplate: "https://example.org/${term}",
  isInternal: false,
  usedIn: [],
  terms: [
    {
      code: "H225",
      label: "Highly flammable",
      description: "Highly flammable liquid and vapour",
      official: true,
      isInternal: false,
    },
    {
      code: "H301",
      label: "",
      description: "",
      official: false,
      isInternal: false,
      added: {
        by: { userId: "jdoe", firstName: "Jane", lastName: "Doe" },
        at: new Date("2026-02-12T09:00:00Z"),
      },
    },
  ],
};

const meta = {
  title: "Settings/VocabularyPage",
  component: VocabularyPage,
  parameters: { nextjs: { appDirectory: true } },
  args: { vocabulary: solvents },
} satisfies Meta<typeof VocabularyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link", { name: "Edit terms" })).toBeNull();
  },
};

/** Each term leads to the website about it. */
export const WithAddresses: Story = {
  args: { vocabulary },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Highly flammable" }),
    ).toHaveAttribute("href", "https://example.org/H225");
    await expect(canvas.getByText("Unofficial")).toBeVisible();
    await expect(canvas.getByText("Jane Doe")).toBeVisible();
  },
};

export const Administrator: Story = {
  args: { canEdit: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Edit terms" }),
    ).toBeVisible();
  },
};

export const Internal: Story = {
  args: { canEdit: true, vocabulary: { ...vocabulary, isInternal: true } },
};

export const WithoutTerms: Story = {
  args: { vocabulary: { ...vocabulary, terms: [] } },
};

export const Mobile: Story = {
  args: { canEdit: true },
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
