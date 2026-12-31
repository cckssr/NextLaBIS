import { Box, Stack } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { clipboardWriteText, stubClipboard } from "@/lib/mocks/clipboardStub";
import type { PropertyFieldCase } from "@/lib/mocks/fieldCases/fieldCase";
import { listCases } from "@/lib/mocks/fieldCases/listCases";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import {
  getPropertyLock,
  PROPERTY_LOCK_TEXT,
} from "@/lib/properties/form/propertyAccess";
import { PROPERTY_FIELD_MIN_WIDTH } from "@/lib/properties/model";
import { ListPropertyField } from "./ListPropertyField.client";

/** The props a form passes to the field for this case. */
function caseArgs({ assignment, raw }: PropertyFieldCase) {
  const lock = getPropertyLock(assignment, raw);
  return {
    id: assignment.propertyType.code,
    propertyType: assignment.propertyType,
    raw,
    readOnlyReason: lock === null ? undefined : PROPERTY_LOCK_TEXT[lock],
  };
}

const meta = {
  title: "Properties/Fields/ListPropertyField",
  component: ListPropertyField,
  args: {
    ...caseArgs(listCases.numbers),
    mode: "view",
    objects: allMockReferenceObjects,
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
  decorators: [
    (Story) => (
      <Box maw={420}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ListPropertyField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Semicolons separate the numbers of an array. */
export const Numbers: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("7; 3; 1; 0.1; 0; -0.1; -1; -3; -7"),
    ).toBeVisible();
  },
};

/** An array without entries is unset. */
export const Empty: Story = {
  args: caseArgs(listCases.empty),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not set")).toBeInTheDocument();
  },
};

/** Fifty numbers are shown, and how many more there are. */
export const LongArray: Story = {
  args: caseArgs(listCases.longArray),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/; … \(151 more\)$/)).toBeVisible();
  },
};

/** No digit of a whole number above 2^53 is lost. */
export const LargeNumbers: Story = {
  args: caseArgs(listCases.largeNumbers),
};

/** The copy button has every entry, one per line, as a spreadsheet takes it. */
export const CopiesAColumn: Story = {
  args: caseArgs(listCases.numbers),
  beforeEach: stubClipboard,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Copy/ }));
    await expect(clipboardWriteText).toHaveBeenCalledWith(
      "7\n3\n1\n0.1\n0\n-0.1\n-1\n-3\n-7",
    );
  },
};

/** The texts of an array have a line each, also an empty one. */
export const Texts: Story = {
  args: caseArgs(listCases.texts),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
    await expect(canvas.getByText("(empty)")).toBeVisible();
  },
};

/** So have timestamps. */
export const Timestamps: Story = { args: caseArgs(listCases.timestamps) };

/** Terms are pills, with a mark at an unofficial one. */
export const Terms: Story = {
  args: caseArgs(listCases.terms),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Unofficial")).toBeVisible();
  },
};

/** The short texts of a multi-value property as well. */
export const Keywords: Story = {
  args: caseArgs(listCases.keywords),
  play: async ({ canvas }) => {
    // One line, although pills may wrap.
    await expect(
      canvas.getByText("lattice fringes").getBoundingClientRect().height,
    ).toBeLessThan(30);
  },
};

/** Objects are links. */
export const Objects: Story = {
  args: caseArgs(listCases.objects),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};

/** Each array of a multi-value array has a line. */
export const Arrays: Story = {
  args: caseArgs(listCases.arrays),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2; 2; 0")).toBeVisible();
  },
};

/** An entry that does not parse is shown as stored, and the error names it. */
export const InvalidEntry: Story = {
  args: caseArgs(listCases.invalidNumber),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("576.4; NaN; 594.8")).toBeVisible();
    await expect(canvas.getByText(/^Entry 2: .*not a number$/)).toBeVisible();
  },
};

/** One text where a list belongs. */
export const InvalidStoredValue: Story = {
  args: caseArgs(listCases.invalidStored),
};

/** A code that is no term any more. */
export const UnknownTerm: Story = { args: caseArgs(listCases.unknownTerm) };

/** An entry that names no object. */
export const InvalidObject: Story = { args: caseArgs(listCases.invalidObject) };

/** In edit mode a list without an input has a lock that says why. */
export const Locked: Story = {
  args: {
    ...caseArgs(listCases.objects),
    mode: "edit",
    readOnlyReason: PROPERTY_LOCK_TEXT.long,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Not editable: /)).toBeInTheDocument();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** An array whose entries would not survive its text field is locked as well. */
export const LockedTexts: Story = {
  args: { ...caseArgs(listCases.texts), mode: "edit" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(`Not editable: ${PROPERTY_LOCK_TEXT.lossy}`),
    ).toBeInTheDocument();
  },
};

/** Nothing sticks out of the narrowest column of the form. */
export const NarrowContainer: Story = {
  args: { mode: "edit" },
  render: (args) => (
    <Stack w={PROPERTY_FIELD_MIN_WIDTH} data-testid="narrow">
      {[
        listCases.longArray,
        listCases.texts,
        listCases.terms,
        listCases.longKeyword,
        listCases.objects,
      ].map((fieldCase, index) => (
        <ListPropertyField
          key={index}
          {...args}
          {...caseArgs(fieldCase)}
          id={`narrow-${index}`}
        />
      ))}
    </Stack>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("narrow");
    const right = box.getBoundingClientRect().right;
    for (const element of box.querySelectorAll("*")) {
      // Hidden text for screen readers has no place.
      if (element.closest('[style*="clip"]')) continue;
      await expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(
        right + 1,
      );
    }
  },
};
