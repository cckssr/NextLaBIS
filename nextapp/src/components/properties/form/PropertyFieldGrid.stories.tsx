import { Box, Text } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import {
  objectDetailAssignments,
  objectDetailMock,
} from "@/lib/mocks/mockObjectDetail";
import { mockReferenceObjects } from "@/lib/mocks/mockObjectReferences";
import { groupBySection } from "@/lib/properties/form/formSections";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type { RawPropertyValues } from "@/lib/properties/model";
import {
  PropertyFieldGrid,
  type PropertyFieldGridProps,
} from "./PropertyFieldGrid.client";
import { useFieldLeave } from "./useFieldLeave";
import { usePropertyForm } from "./usePropertyForm";

interface GridStoryProps extends Omit<
  PropertyFieldGridProps,
  "form" | "trackLeaving"
> {
  properties: RawPropertyValues;
  objects: readonly ObjectReferenceOption[];
}

/** The grid with the state of a form, which `EntityPropertyFields` holds. */
function GridWithForm({
  properties,
  objects,
  onUseStored,
  ...props
}: GridStoryProps) {
  const { assignments } = props;
  const form = usePropertyForm({ assignments, properties, objects });
  const trackLeaving = useFieldLeave(form.leaveField);
  return (
    <PropertyFieldGrid
      {...props}
      form={form}
      trackLeaving={trackLeaving}
      onUseStored={(code) => {
        form.takeStoredValue(code);
        onUseStored?.(code);
      }}
    />
  );
}

const [firstSection] = groupBySection(objectDetailAssignments);

/**
 * One section of
 * [Properties/Form/EntityPropertyFields](?path=/docs/properties-form-entitypropertyfields--docs).
 */
const meta = {
  title: "Properties/Form/PropertyFieldGrid",
  component: GridWithForm,
  args: {
    assignments: firstSection.assignments,
    properties: objectDetailMock.properties,
    objects: mockReferenceObjects,
    mode: "edit",
    idPrefix: "story",
    onUseStored: fn(),
  },
  argTypes: {
    mode: { control: "inline-radio", options: ["view", "edit"] },
  },
} satisfies Meta<typeof GridWithForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const View: Story = { args: { mode: "view" } };

/** A changed field shows the value in openBIS until it is reset. */
export const Edit: Story = {
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const [input] = canvas.getAllByRole<HTMLInputElement>("textbox");
    const stored = input.value;
    await expect(canvasElement.querySelector("[data-changed]")).toBeNull();

    await userEvent.type(input, "9");
    await expect(input.closest("[data-changed]")).not.toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: /^Reset / }));
    await expect(args.onUseStored).toHaveBeenCalledOnce();
    await expect(canvasElement.querySelector("[data-changed]")).toBeNull();
    await expect(canvas.getAllByRole("textbox")[0]).toHaveValue(stored);
  },
};

/** View mode can say something below a field, which is then marked. */
export const WithNote: Story = {
  args: {
    mode: "view",
    renderNote: ({ ordinal }) =>
      ordinal === firstSection.assignments[0].ordinal ? (
        <Text size="xs">A note about this value</Text>
      ) : null,
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("A note about this value")).toBeVisible();
    await expect(canvasElement.querySelectorAll("[data-changed]")).toHaveLength(
      1,
    );
  },
};

/** One column when there is no room for more. */
export const NarrowContainer: Story = {
  decorators: [
    (Story) => (
      <Box w={320}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvasElement }) => {
    const lefts = [...canvasElement.querySelectorAll("[data-property]")].map(
      (field) => field.getBoundingClientRect().left,
    );
    await expect(new Set(lefts).size).toBe(1);
  },
};
