import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { diffText } from "@/lib/history/textDiff";
import { TextDiffView } from "./TextDiffView.client";

const LONG =
  "The crude product was precipitated with ethanol, centrifuged, and redispersed in hexane. ".repeat(
    10,
  );

const meta = {
  title: "Entities/History/TextDiffView",
  component: TextDiffView,
  args: {
    diff: diffText(
      "Hot injection at 280 °C.\nWashed with ethanol.",
      "Hot injection at 300 °C.\nWashed twice with ethanol.",
    ),
  },
} satisfies Meta<typeof TextDiffView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Removed and added words are elements of their own, not only colours. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("280").tagName).toBe("DEL");
    await expect(canvas.getByText("300").tagName).toBe("INS");
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

/** Only the words around a change show at first. */
export const LongText: Story = {
  args: {
    diff: diffText(`${LONG}At 280 °C. ${LONG}`, `${LONG}At 300 °C. ${LONG}`),
  },
  play: async ({ canvas, userEvent }) => {
    const text = canvas.getByText("280").parentElement;
    await expect(text?.textContent?.length).toBeLessThan(120);
    await userEvent.click(
      canvas.getByRole("button", { name: "Show full text" }),
    );
    await expect(text?.textContent?.length).toBeGreaterThan(1000);
    await userEvent.click(
      canvas.getByRole("button", { name: "Show changes only" }),
    );
    await expect(text?.textContent?.length).toBeLessThan(120);
  },
};

/** Nothing is marked in a first version, because all of it is new. */
export const FirstVersion: Story = {
  args: { diff: diffText(null, "Hot injection at 300 °C.") },
};

export const Cleared: Story = {
  args: { diff: diffText("Hot injection at 300 °C.", null) },
};

/** Text without spaces wraps. */
export const NoSpaces: Story = {
  args: { diff: diffText("a".repeat(300), "b".repeat(300)) },
};
