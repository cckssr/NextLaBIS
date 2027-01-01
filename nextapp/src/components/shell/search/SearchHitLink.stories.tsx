import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { searchEntitiesMock } from "@/lib/search/mockProvider";
import type { SearchHit } from "@/lib/search/model";
import { SearchHitLink } from "./SearchHitLink.client";

/** The best result for a text in the mock data. */
function hitFor(text: string): SearchHit {
  const [hit] = searchEntitiesMock(text).hits;
  if (!hit) throw new Error(`The mock data has nothing for "${text}"`);
  return hit;
}

/** Part of [Shell/Search/QuickSearch](?path=/docs/shell-search-quicksearch--docs). */
const meta = {
  title: "Shell/Search/SearchHitLink",
  component: SearchHitLink,
  args: {
    hit: hitFor("QD_REF_CDSE"),
    words: ["quantum", "dot"],
    onClick: fn((event) => event.preventDefault()),
  },
} satisfies Meta<typeof SearchHitLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Named like the text, so there is nothing to explain. */
export const Default: Story = {
  play: async ({ canvas, args, userEvent }) => {
    const link = canvas.getByRole("link");
    await expect(link).toHaveTextContent(/^Object CdSe quantum dot/);
    await userEvent.click(link);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

/** Without a name, the code takes its place. */
export const WithoutName: Story = {
  args: { hit: hitFor("QD_B1_001"), words: ["b1"] },
};

/** Says which value contains the words. */
export const FoundInProperty: Story = {
  args: { hit: hitFor("QD_B1_001 washed"), words: ["QD_B1_001", "washed"] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Preparation notes: /)).toBeVisible();
  },
};

/** openBIS does not say why it found this one. */
export const FoundElsewhere: Story = {
  args: {
    hit: { ...hitFor("QD_B1_001"), match: "elsewhere" },
    words: ["admin"],
  },
};

/** A space is in nothing, and has neither name nor type. */
export const Space: Story = {
  args: { hit: hitFor("SPACE_ONE"), words: ["space"] },
};

/** Every line ends with "…". */
export const LongTexts: Story = {
  args: {
    hit: {
      ...meta.args.hit,
      name: "Optical characterization of core-shell quantum dots at low temperature under continuous excitation",
      place:
        "/LAB/QUANTUM_DOTS_LONG_TERM_STABILITY_STUDY_2026/OPTICAL_MEASUREMENTS",
      match: {
        label: "Date on which conditioning of the test piece started",
        text: "stored in the dark at 4 °C under argon until the first measurement",
      },
    },
  },
  globals: { viewport: { value: "mobile1", isRotated: false } },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link");
    await expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth);
  },
};
