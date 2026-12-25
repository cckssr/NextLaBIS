import { Box, Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor, within } from "storybook/test";

import { getBreadcrumbsMock } from "../../../lib/breadcrumbs/mockProvider";
import { deleteDraft } from "../../../lib/drafts/draftStore";
import {
  objectDetailAssignments,
  objectDetailMock,
} from "../../../lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "../../../lib/mocks/mockObjectReferences";
import { propertySectionLinks } from "../../../lib/properties/form/formSections";
import { EntityPropertyFields } from "../../properties/form/EntityPropertyFields.client";
import { EntityEditButton } from "../../shared/EntityEdit/EntityEditButton.client";
import { EntityEditProvider } from "../../shared/EntityEdit/EntityEditProvider.client";
import { Breadcrumbs } from "../../shell/Breadcrumbs.client";
import { EntityHeader } from "./EntityHeader.client";
import { EntityIdentification } from "./EntityIdentification.client";
import { EntityPageLayout } from "./EntityPageLayout.server";
import { EntityStickyHeader } from "./EntityStickyHeader.client";

const DRAFT_KEY = "story:entity-page-layout";

const properties = {
  actions: <EntityEditButton />,
  content: (
    <EntityPropertyFields
      assignments={objectDetailAssignments}
      properties={objectDetailMock.properties}
      objects={mockReferenceObjects}
      draftKey={DRAFT_KEY}
      anchorPrefix="properties"
    />
  ),
  headings: propertySectionLinks(
    "properties",
    objectDetailAssignments,
    objectDetailMock.properties,
  ),
};

const list = (...codes: string[]) => ({
  content: <Text>{codes.join(", ")}</Text>,
  count: codes.length,
});

const meta = {
  title: "Entities/Page/EntityPageLayout",
  component: EntityPageLayout<"OBJECT">,
  // The stories use the real section anchors, which are unique per page.
  parameters: { docs: { story: { inline: false, height: "600px" } } },
  args: {
    kind: "OBJECT",
    breadcrumbs: (
      <Breadcrumbs
        crumbs={getBreadcrumbsMock("OBJECT", objectDetailMock.permId)}
      />
    ),
    header: <EntityHeader entity={objectDetailMock} />,
    stickyHeader: (
      <EntityStickyHeader
        entity={objectDetailMock}
        actions={<EntityEditButton secondary />}
      />
    ),
    identification: <EntityIdentification entity={objectDetailMock} />,
    sections: {},
  },
  decorators: [
    (Story) => (
      <EntityEditProvider onSave={async () => ({ ok: true })}>
        <Story />
      </EntityEditProvider>
    ),
  ],
  beforeEach: () => deleteDraft(DRAFT_KEY),
} satisfies Meta<typeof EntityPageLayout<"OBJECT">>;

export default meta;
type Story = StoryObj<typeof meta>;

const withoutStorage = {
  ...objectDetailMock.properties,
  "QUANTUM_DOT_SAMPLE.STORAGE_SOLVENT": null,
  "QUANTUM_DOT_SAMPLE.STORAGE_TEMPERATURE": null,
  "QUANTUM_DOT_SAMPLE.EXPIRATION_DATE": null,
};

/** A property section without values has a link only while it is shown. */
export const EmptyPropertySection: Story = {
  args: {
    sections: {
      properties: {
        content: (
          <EntityPropertyFields
            assignments={objectDetailAssignments}
            properties={withoutStorage}
            objects={mockReferenceObjects}
            anchorPrefix="properties"
          />
        ),
        headings: propertySectionLinks(
          "properties",
          objectDetailAssignments,
          withoutStorage,
        ),
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    const link = () => canvas.queryByRole("link", { name: "Storage" });
    await expect(canvas.getByRole("link", { name: "Notes" })).toBeVisible();
    await expect(link()).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show 3 empty fields" }),
    );
    await waitFor(() => expect(link()).toBeVisible());
    await userEvent.click(
      canvas.getByRole("button", { name: "Hide empty fields" }),
    );
    await waitFor(() => expect(link()).toBeNull());
  },
};

/** Sections follow the order of the entity kind, not of the page's code. */
export const Default: Story = {
  args: {
    sections: {
      datasets: list("20240116101500001-6001", "20240117143000002-6002"),
      children: { content: null, count: 0 },
      parents: list("PRECURSOR_017"),
      properties,
    },
  },
  play: async ({ canvas }) => {
    const headings = canvas
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    await expect(headings).toEqual([
      "Identification",
      "Properties",
      "Parents (1)",
      "Children (0)",
      "Datasets (2)",
    ]);
    // Every link leads to a heading that exists.
    const links = canvas
      .getByRole("navigation", { name: "On this page" })
      .querySelectorAll("a");
    await expect(links.length).toBeGreaterThan(4);
    for (const link of links) {
      const id = decodeURIComponent(link.hash.slice(1));
      await expect(document.getElementById(id), id).not.toBeNull();
    }
  },
};

/** Editing can start anywhere on the page, not only at its top. */
export const EditAfterScrolling: Story = {
  args: Default.args,
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("heading", { name: "Storage" }).scrollIntoView();
    const header = await canvas.findByTestId("entity-sticky-header");
    const heading = canvas.getByRole("heading", { name: "Storage" });
    await expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      header.getBoundingClientRect().bottom,
    );
    await userEvent.click(within(header).getByRole("button", { name: "Edit" }));
    await expect(canvas.getByRole("button", { name: "Cancel" })).toBeVisible();
    await expect(window.scrollY).toBeGreaterThan(100);
    window.scrollTo(0, 0);
  },
};

/**
 * A link opens its section. The headings inside a collapsed section have no
 * link; the ones of the property form come back with it.
 */
export const LinkToCollapsedSection: Story = {
  args: Default.args,
  play: async ({ canvas, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "On this page" });
    // In the test runner the link would leave the page.
    nav.addEventListener("click", (event) => event.preventDefault());
    const toggle = canvas.getByRole("button", { name: "Properties" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await waitFor(() =>
      expect(within(nav).queryByRole("link", { name: "Storage" })).toBeNull(),
    );

    await userEvent.click(
      within(nav).getByRole("link", { name: "Properties" }),
    );
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(
      await within(nav).findByRole("link", { name: "Storage" }),
    ).toBeVisible();
    window.scrollTo(0, 0);
  },
};

/** *Edit* opens the properties. */
export const EditCollapsedProperties: Story = {
  args: Default.args,
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Properties" });
    await userEvent.click(toggle);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[0]);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByLabelText(/^Quality score/)).toBeVisible();
  },
};

/** A section can say more precisely what it lists. */
export const OwnTitle: Story = {
  args: {
    sections: {
      children: { ...list("QD_HS_002"), title: "Children in other projects" },
      parents: list("PRECURSOR_017"),
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Children in other projects (1)" }),
    ).toHaveAttribute("id", "children");
    await expect(
      canvas.getByRole("link", { name: /^Children in other projects/ }),
    ).toHaveAttribute("href", "#children");
  },
};

/** A single section needs no links. */
export const SingleSection: Story = {
  args: { sections: { parents: list("PRECURSOR_017") } },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("navigation", { name: "On this page" }),
    ).toBeNull();
  },
};

/** One failed section does not take the others with it. */
export const SectionFailed: Story = {
  args: {
    sections: {
      parents: { content: null, error: "openBIS did not answer in time." },
      children: list("QD_B1_002"),
    },
  },
};

/** Little space, e.g. on a phone: one column without the links. */
export const NarrowContainer: Story = {
  args: Default.args,
  decorators: [
    (Story) => (
      <Box maw={360}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("navigation", { name: "On this page" }),
    ).toBeNull();
  },
};
