import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor } from "storybook/test";

import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { RelatedObject } from "@/lib/objects/model";
import { OBJECT_SEARCH_TEXTS } from "@/components/properties/reference/useObjectSearch";
import { ObjectPicker } from "./ObjectPicker.client";

const search = (text: string) =>
  searchObjectsMock({ text, relation: "parents" });

const meta = {
  title: "Entities/Relations/ObjectPicker",
  component: ObjectPicker,
  args: {
    label: "Add parent",
    exclude: new Set<string>(),
    onSearch: fn(async (text: string) => search(text)),
    onPick: fn(),
  },
} satisfies Meta<typeof ObjectPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hands over the chosen object and is empty for the next one. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox", { name: "Add parent" });
    // Nothing is loaded before the user needs it.
    await expect(args.onSearch).not.toHaveBeenCalled();
    await userEvent.type(input, "QD_B1_00");
    await userEvent.click(
      await screen.findByRole("option", { name: /^QD_B1_002/ }),
    );
    await expect(args.onPick).toHaveBeenCalledWith(
      expect.objectContaining({ code: "QD_B1_002" }),
    );
    await expect(input).toHaveValue("");
  },
};

/** Without text it offers the objects changed last. */
export const Opened: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect((await screen.findAllByRole("option")).length).toBeGreaterThan(
      1,
    );
    await expect(args.onSearch).toHaveBeenCalledWith("");
  },
};

/** Enter picks the only match, e.g. for a permId from a barcode. */
export const EnterPicksOnlyMatch: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const [object] = search("QD_B1_001");
    await userEvent.type(canvas.getByRole("combobox"), object.permId);
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
    await screen.findByRole("option", { name: /^QD_B1_001/ });
    await userEvent.keyboard("{Enter}");
    await expect(args.onPick).toHaveBeenCalledWith(object);
  },
};

/** Objects that are linked already are not offered again. */
export const Excluded: Story = {
  args: { exclude: new Set(search("QD_B1_001").map(({ permId }) => permId)) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "QD_B1_001");
    await expect(
      await screen.findByText(OBJECT_SEARCH_TEXTS.nothingFound),
    ).toBeInTheDocument();
  },
};

export const Searching: Story = {
  args: { onSearch: fn(() => new Promise<RelatedObject[]>(() => {})) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(
      await screen.findByText(OBJECT_SEARCH_TEXTS.searching),
    ).toBeInTheDocument();
  },
};

/** A failed search is not taken for one without matches. */
export const SearchFailed: Story = {
  args: { onSearch: fn(() => Promise.reject(new Error("No connection"))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(
      await canvas.findByText(OBJECT_SEARCH_TEXTS.failed),
    ).toBeVisible();
    await expect(
      screen.queryByText(OBJECT_SEARCH_TEXTS.nothingFound),
    ).toBeNull();
  },
};
