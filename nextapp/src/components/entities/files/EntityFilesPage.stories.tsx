import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { ChangeFiles } from "@/lib/files/fileChanges";
import { getBreadcrumbsMock } from "@/lib/breadcrumbs/mockProvider";
import { afsFiles } from "@/lib/mocks/entityShapes/entityShapeCases";
import { mockImageHref } from "@/lib/mocks/mockUploads";
import type { OpenbisFile } from "@/lib/model/OpenBISModel";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { EntityFilesPage } from "./EntityFilesPage.client";

const [spectrum] = afsFiles.filter(({ directory }) => !directory);
const PERM_ID = "20240115093015001-5001";
const PAGE = `/object/${PERM_ID}/files`;

const file = (path: string, size = 48_213): OpenbisFile => ({
  ...spectrum,
  path,
  name: path.slice(path.lastIndexOf("/") + 1),
  size,
});

/** The address of the page, without the query. */
const at = (pathname: string, query: Record<string, string> = {}) => ({
  nextjs: { appDirectory: true, navigation: { pathname, query } },
});

const meta = {
  title: "Entities/Files/EntityFilesPage",
  component: EntityFilesPage,
  parameters: { layout: "fullscreen", ...at(PAGE) },
  args: {
    data: {
      kind: "OBJECT",
      permId: PERM_ID,
      code: "QD_B1_001",
      name: "CdSe core, 595 nm",
      files: [
        file("/notes.txt", 830),
        file("/spectra/pl_595nm.csv"),
        file("/spectra/pl_map.tiff", 2_310_400),
        file("/spectra/raw/pl_595nm.dat"),
      ],
      folders: ["/images"],
      canOrganise: true,
      canUpload: true,
    },
    breadcrumbs: <Breadcrumbs crumbs={getBreadcrumbsMock("OBJECT", PERM_ID)} />,
    onChange: fn<ChangeFiles>(async () => ({ ok: true })),
    imageHref: mockImageHref,
    onNavigate: fn(),
  },
} satisfies Meta<typeof EntityFilesPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Folders and files change the address, so both can be shared. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const table = within(canvas.getByRole("table"));
    await userEvent.click(table.getByRole("link", { name: "spectra" }));
    await expect(args.onNavigate).toHaveBeenLastCalledWith(`${PAGE}/spectra`);
    await userEvent.click(table.getByRole("link", { name: "notes.txt" }));
    await expect(args.onNavigate).toHaveBeenLastCalledWith(
      `${PAGE}?file=notes.txt`,
    );
  },
};

/** The address names a folder and a file. */
export const WithDetails: Story = {
  parameters: at(`${PAGE}/spectra`, { file: "pl_map.tiff" }),
  play: async ({ args, userEvent }) => {
    // Next to the list or, on a narrow screen, in a dialog.
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "pl_map.tiff" })).toBeVisible(),
    );
    await userEvent.click(screen.getByRole("button", { name: /^Close/ }));
    await expect(args.onNavigate).toHaveBeenLastCalledWith(`${PAGE}/spectra`);
  },
};

/** A file goes out of its folder, into another one of the tree. */
export const DraggedOnTree: Story = {
  parameters: at(`${PAGE}/spectra`),
  play: async ({ canvasElement, canvas, args }) => {
    const folder = canvasElement.querySelector(
      'a[data-drop-folder="/images"]',
    )!;
    const handle = canvas.getByRole("button", { name: "Move pl_595nm.csv" });
    const dataTransfer = new DataTransfer();
    for (const [type, target] of [
      ["dragstart", handle],
      ["dragover", folder],
      ["drop", folder],
    ] as const)
      target.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }),
      );
    await screen.findByText("pl_595nm.csv moved to images");
    await expect(args.onChange).toHaveBeenCalledWith(expect.anything(), {
      type: "move",
      path: "/spectra/pl_595nm.csv",
      to: "/images/pl_595nm.csv",
    });
  },
};

/** A shared address can be older than the files. */
export const MissingFolder: Story = {
  parameters: at(`${PAGE}/spectra_old`),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "spectra_old is not here.",
    );
    await expect(canvas.getByRole("link", { name: "notes.txt" })).toBeVisible();
  },
};

/** Files of a dataset can only be looked at. */
export const Dataset: Story = {
  parameters: at(`/dataset/${PERM_ID}/files/original`),
  args: {
    data: {
      ...meta.args.data,
      kind: "DATASET",
      files: [file("/original/a.csv"), file("/original/day_1/b.csv")].map(
        (entry) => ({ ...entry, lastModified: undefined }),
      ),
      folders: undefined,
      canOrganise: false,
      canUpload: false,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: /folder/ })).toBeNull();
    await expect(
      canvas.getByRole("link", { name: "Back to dataset" }),
    ).toBeVisible();
  },
};

export const NoFiles: Story = {
  args: {
    data: { ...meta.args.data, files: [], folders: [], canUpload: false },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No files")).toBeVisible();
  },
};

export const NotLoaded: Story = {
  args: {
    data: {
      ...meta.args.data,
      files: [],
      folders: undefined,
      filesError:
        "The file server of openBIS did not send them. Reload the page to try again.",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /Upload/ })).toBeNull();
  },
};

export const Mobile: Story = {
  parameters: at(`${PAGE}/spectra`),
  globals: { viewport: { value: "mobile1", isRotated: false } },
};
