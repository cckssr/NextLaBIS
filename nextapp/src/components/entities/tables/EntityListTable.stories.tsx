import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, mocked, waitFor } from "storybook/test";

import { firstPageOf, type LoadEntityList } from "@/lib/entities/entityList";
import { getObjectListMock } from "@/lib/entities/entityListMock";
import { findMockCollection } from "@/lib/mocks/mockCollection";
import { getMockProjects } from "@/lib/mocks/mockEntities";
import { EntityListTable } from "./EntityListTable.client";

const inCollection = (code: string) =>
  ({
    kind: "OBJECT",
    place: { kind: "COLLECTION", id: findMockCollection(code).permId },
  }) as const;

const longList = inCollection("QD_SCREENING");
const firstPage = getObjectListMock(firstPageOf(longList));

const onLoad: LoadEntityList = async (query) => getObjectListMock(query);

const meta = {
  title: "Entities/Tables/EntityListTable",
  component: EntityListTable,
  args: {
    list: longList,
    firstPage,
    onLoad: fn(onLoad),
  },
} satisfies Meta<typeof EntityListTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The page has the first rows; the next ones come when the user asks. */
export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("1–100 of 250")).toBeVisible();
    await expect(args.onLoad).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(
      await canvas.findByRole("link", { name: "QD_SCR_101" }),
    ).toBeInTheDocument();
    await expect(canvas.queryByRole("link", { name: "QD_SCR_1" })).toBeNull();
    await expect(canvas.getByText("101–200 of 250")).toBeVisible();
  },
};

/** The server sorts all rows, not only those of the page. */
export const Sorted: Story = {
  play: async ({ canvas, userEvent }) => {
    const heading = canvas.getByRole("button", { name: "Last modified" });
    await userEvent.click(heading);
    await userEvent.click(heading);
    await expect(
      canvas.getByRole("columnheader", { name: "Last modified" }),
    ).toHaveAttribute("aria-sort", "descending");
    await expect(
      await canvas.findByRole("link", { name: "QD_SCR_250" }),
    ).toBeInTheDocument();
    // openBIS cannot sort by the name.
    await expect(canvas.queryByRole("button", { name: "Name" })).toBeNull();
  },
};

/** The search starts on the first page again. */
export const Searched: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "3" }));
    await userEvent.type(canvas.getByRole("textbox"), "scr_24 reference");
    await expect(await canvas.findByText("1 row found")).toBeInTheDocument();
    await expect(
      canvas.getByRole("link", { name: "QD_SCR_240" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Next page" }),
    ).toBeNull();
  },
};

export const NothingFound: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox"), "no such object");
    await expect(await canvas.findByText("Nothing found")).toBeVisible();
  },
};

/** The rows before stay, pale, while others are loading. */
export const Loading: Story = {
  args: { onLoad: fn<LoadEntityList>(() => new Promise(() => {})) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(canvas.getByRole("table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(canvas.getByRole("link", { name: "QD_SCR_1" })).toBeVisible();
  },
};

/** The user can try again, with the same page, search, and sorting. */
export const Failed: Story = {
  beforeEach: ({ args }) => {
    mocked(args.onLoad!).mockRejectedValueOnce(
      new Error("The server did not answer as expected."),
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "The server did not answer as expected.",
    );
    await expect(canvas.queryByRole("link", { name: "QD_SCR_1" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(
      await canvas.findByRole("link", { name: "QD_SCR_101" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull());
  },
};

/** Objects of a project say which collection each is in. */
export const WithCollection: Story = {
  args: {
    ownerColumn: "collection",
    list: {
      kind: "OBJECT",
      place: { kind: "PROJECT", id: getMockProjects()[0].permId },
    },
    firstPage: { ...firstPage, total: 250 },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("link", { name: "QD_SCREENING" })[0],
    ).toBeVisible();
  },
};

/** The page has all rows, so the browser sorts and searches them. */
export const AllLoaded: Story = {
  args: {
    list: inCollection("QD_BATCH_001"),
    firstPage: getObjectListMock(firstPageOf(inCollection("QD_BATCH_001"))),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Code" }));
    await expect(args.onLoad).not.toHaveBeenCalled();
    await expect(
      canvas.queryByRole("button", { name: "Next page" }),
    ).toBeNull();
  },
};
