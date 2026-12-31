import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import {
  fieldCaseArgs,
  type PropertyFieldCase,
} from "@/lib/mocks/fieldCases/fieldCase";
import { listCases } from "@/lib/mocks/fieldCases/listCases";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import { searchObjectsMock } from "@/lib/objects/linkProvider";
import type { ObjectSearchQuery } from "@/lib/objects/model";
import { HIDDEN_LINK_ERRORS } from "@/lib/openbis/findHiddenLinks";
import { getPropertyCodec } from "@/lib/properties/codecs/codecRegistry";
import {
  PROPERTY_FIELD_MIN_WIDTH,
  type PropertyCodec,
} from "@/lib/properties/model";
import { OBJECT_SEARCH_TEXTS } from "../reference/useObjectSearch";
import {
  ObjectListField,
  type ObjectListFieldProps,
} from "./ObjectListField.client";

function caseArgs(fieldCase: PropertyFieldCase) {
  const { propertyType } = fieldCase.assignment;
  const codec = getPropertyCodec(propertyType) as PropertyCodec<
    readonly string[]
  >;
  return {
    ...fieldCaseArgs(fieldCase, codec),
    objectTypeCode: propertyType.objectTypeCode,
  };
}

/** Holds the value like a form would, and forwards to the spies. */
function ControlledField(args: ObjectListFieldProps) {
  const [value, setValue] = useState(args.value);
  const [objects, setObjects] = useState(args.objects);
  return (
    <ObjectListField
      {...args}
      value={value}
      objects={objects}
      onPick={(object) => setObjects([...objects, object])}
      onChange={(next) => {
        setValue(next);
        args.onChange?.(next);
      }}
    />
  );
}

const meta = {
  title: "Properties/Fields/ObjectListField",
  component: ObjectListField,
  args: {
    ...caseArgs(listCases.objects),
    objects: allMockReferenceObjects,
    onSearch: fn(async (query: ObjectSearchQuery) => searchObjectsMock(query)),
    mode: "edit",
    onChange: fn(),
  },
  argTypes: { objects: { control: false } },
  render: (args) => (
    <ControlledField key={`${args.code}-${String(args.value)}`} {...args} />
  ),
  decorators: [
    (Story) => (
      <Box maw={480}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ObjectListField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The linked objects, and below them the search. */
export const Default: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(
      args.value?.length ?? 0,
    );
    await expect(canvas.getAllByRole("link")[0]).toBeVisible();
  },
};

/** Unset: only the search. */
export const Empty: Story = {
  args: caseArgs(listCases.objectsEmpty),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("list")).toBeNull();
  },
};

/** The marker of a mandatory property. */
export const Mandatory: Story = {
  args: { ...caseArgs(listCases.objectsEmpty), mandatory: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toHaveAttribute(
      "aria-required",
      "true",
    );
  },
};

/** The search stays open after a click, with a check mark at chosen objects. */
export const PickSeveral: Story = {
  args: caseArgs(listCases.objectsEmpty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    await userEvent.click(input);
    await userEvent.click((await screen.findAllByRole("option"))[0]);
    await expect(args.onChange).toHaveBeenLastCalledWith([expect.any(String)]);
    await expect(input).toHaveFocus();
    await waitFor(() =>
      expect(screen.getByRole("option", { name: /, selected$/ })).toBeVisible(),
    );
    await userEvent.click(screen.getAllByRole("option")[1]);
    await expect(args.onChange).toHaveBeenLastCalledWith([
      expect.any(String),
      expect.any(String),
    ]);
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    // Picking an object again removes it.
    await waitFor(() =>
      expect(
        screen.getAllByRole("option", { name: /, selected$/ }),
      ).toHaveLength(2),
    );
    await userEvent.click(screen.getAllByRole("option")[0]);
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1);
    await expect(input).toHaveFocus();
    // Escape closes the search, a click opens it again.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
  },
};

/** Codes scanned one after the other: each ends with Enter. */
export const ScanSeveral: Story = {
  args: caseArgs(listCases.objectsEmpty),
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole("combobox");
    const objects = searchObjectsMock({
      text: "",
      objectTypeCode: args.objectTypeCode,
    }).slice(0, 2);
    for (const [index, { permId }] of objects.entries()) {
      await userEvent.type(input, `${permId}{Enter}`);
      await waitFor(() =>
        expect(args.onChange).toHaveBeenCalledTimes(index + 1),
      );
      await expect(input).toHaveValue("");
    }
    // The same code once more removes nothing.
    await userEvent.type(input, `${objects[1].permId}{Enter}`);
    await waitFor(() => expect(input).toHaveValue(""));
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(args.onChange).toHaveBeenLastCalledWith(
      objects.map(({ permId }) => permId),
    );
    await expect(input).toHaveFocus();
  },
};

/** The focus moves on, so that a list can be emptied with the keyboard. */
export const RemoveAll: Story = {
  play: async ({ canvas, userEvent, args }) => {
    canvas.getAllByRole("button", { name: /^Remove / })[0].focus();
    await userEvent.keyboard("{Enter}".repeat(args.value?.length ?? 0));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(canvas.getByRole("combobox")).toHaveFocus();
  },
};

/** No object matches the search. */
export const NothingFound: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "xyzxyz");
    await expect(
      await screen.findByText(OBJECT_SEARCH_TEXTS.nothingFound),
    ).toBeVisible();
  },
};

/** The search failed. */
export const SearchFailed: Story = {
  args: { onSearch: fn(() => Promise.reject(new Error("No connection"))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(
      await canvas.findByText(OBJECT_SEARCH_TEXTS.failed),
    ).toBeVisible();
  },
};

/** An entry that does not resolve has its own error and can be removed. */
export const UnresolvedEntry: Story = {
  args: { value: ["20250101000000099-9999", ...(meta.args.value ?? [])] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByText("Object not found: 20250101000000099-9999"),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove 20250101000000099-9999" }),
    );
    await expect(args.onChange).toHaveBeenLastCalledWith(meta.args.value);
  },
};

/** Saving is refused, because it would remove links the user cannot see. */
export const HiddenLinks: Story = {
  args: {
    error: HIDDEN_LINK_ERRORS.hidden(
      ["20260110101500018-7018", "8"].map((reference) => ({
        reference,
        from: Date.parse("2026-02-12T10:00:00Z"),
        author: { userId: "anna", firstName: "Anna", lastName: "Example" },
      })),
    ),
  },
};

/** An error of the form. */
export const ErrorState: Story = {
  name: "Error",
  args: { ...caseArgs(listCases.objectsEmpty), error: "Required" },
};

/** Long names wrap in the narrowest column; the buttons stay whole. */
export const NarrowContainer: Story = {
  args: {
    value: allMockReferenceObjects.slice(0, 4).map(({ permId }) => permId),
    objectTypeCode: undefined,
  },
  decorators: [
    (Story) => (
      <Box w={PROPERTY_FIELD_MIN_WIDTH} data-testid="narrow">
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas }) => {
    const box = canvas.getByTestId("narrow");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};
