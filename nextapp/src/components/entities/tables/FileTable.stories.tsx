import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { afsFiles } from "../../../lib/mocks/entityShapes/entityShapeCases";
import { FileTable } from "./FileTable.client";

const files = afsFiles.filter(({ directory }) => !directory);
const [spectrum] = files;

const meta = {
  title: "Entities/Tables/FileTable",
  component: FileTable,
  args: { files },
} satisfies Meta<typeof FileTable>;

export default meta;
type Story = StoryObj<typeof meta>;

const sizes = (canvas: { getAllByRole: (role: string) => HTMLElement[] }) =>
  canvas
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.children[1].textContent);

/** The path shows the folders. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("spectra/pl_595nm.csv")).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** Sizes are written in the display locale, but sorted as numbers. */
export const SortedBySize: Story = {
  args: {
    files: [
      ...files,
      { ...spectrum, path: "/notes.txt", name: "notes.txt", size: 830 },
    ],
  },
  globals: { locale: "de-DE" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Size" }));
    await expect(sizes(canvas)).toEqual(["830 Byte", "48,2 kB", "1 MB"]);
  },
};

/** Size and date are optional. */
export const UnknownSizeAndDate: Story = {
  args: {
    files: [{ ...spectrum, size: undefined, lastModified: undefined }],
  },
};

/** More than ten files can be searched, also by folder. */
export const ManyFiles: Story = {
  args: {
    files: Array.from({ length: 24 }, (_, index) => {
      const name = `frame_${index + 1}.tif`;
      const folder = index < 12 ? "day_1" : "day_2";
      return { ...spectrum, name, path: `/${folder}/${name}` };
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "day_2/");
    await expect(canvas.getAllByRole("row")).toHaveLength(13);
  },
};

export const LongPath: Story = {
  args: {
    files: [
      {
        ...spectrum,
        path: `/${"measurement_series_2026/".repeat(6)}photoluminescence_595nm_room_temperature.csv`,
      },
      ...files,
    ],
  },
};
