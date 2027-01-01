"use client";

import {
  ActionIcon,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { useRef } from "react";

import type { SearchObjects } from "@/lib/objects/model";
import { requestObjects } from "@/lib/objects/objectRequests";
import {
  findObjectReference,
  objectReferenceValidator,
  type ObjectReferenceOption,
} from "@/lib/properties/codecs/objectCodecs";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import { propertyInputProps } from "../base/propertyFieldIds";
import { usePropertyShellProps } from "../base/usePropertyShellProps";
import { ObjectSummary } from "../reference/ObjectSummary";
import {
  OBJECT_SEARCH_TEXTS,
  useObjectSearch,
} from "../reference/useObjectSearch";

export interface ObjectListFieldProps extends PropertyFieldProps<
  readonly string[]
> {
  /**
   * Objects the entries can refer to: those of the stored values, and those
   * picked since (`onPick`).
   */
  objects: readonly ObjectReferenceOption[];
  /** Only objects of this type are offered and valid. */
  objectTypeCode?: string;
  /** Finds the objects to offer; by default the server does. */
  onSearch?: SearchObjects;
  /** Called before `onChange` with the object that was added. */
  onPick?: (object: ObjectReferenceOption) => void;
}

/**
 * Input for multi-value `OBJECT` properties
 * ([#749](https://github.com/cckssr/NextLaBIS/issues/749)): the linked objects
 * as a list, and below it a search for more. To show them, use
 * [ListPropertyField](?path=/docs/properties-fields-listpropertyfield--docs).
 *
 * It searches like the
 * [field of a single object](?path=/docs/properties-fields-objectpropertyfield--docs).
 * After an object was picked, the search is empty and stays open for the next
 * one. Linked objects have a check mark there, and picking one removes it. An entry that does not resolve stays, with its error, until it is
 * removed.
 *
 * Objects the user may not see are missing here without a hint, so saving is
 * refused if there are any (`findHiddenLinks`).
 *
 * Decisions: Storybook page "Properties/Introduction", section Lists.
 */
export function ObjectListField(props: ObjectListFieldProps) {
  const {
    code,
    label,
    onChange,
    onFocus,
    onBlur,
    mandatory,
    placeholder,
    hint,
    objects,
    objectTypeCode,
    onSearch = requestObjects,
    onPick,
  } = props;
  const shellProps = usePropertyShellProps(props);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const references = props.value ?? [];
  const validate = objectReferenceValidator(objects, objectTypeCode);
  const entries = references.map((reference) => ({
    reference,
    object: findObjectReference(reference, objects),
    error: validate(reference),
  }));

  const { failed, selectProps } = useObjectSearch({
    onSearch: (text) => onSearch({ text, objectTypeCode }),
    onPick: (object) => {
      onPick?.(object);
      onChange?.([...references, object.permId]);
    },
    onUnpick: ({ permId }) =>
      change(
        references.filter(
          (_, index) => entries[index].object?.permId !== permId,
        ),
      ),
    picked: new Set(entries.flatMap(({ object }) => object?.permId ?? [])),
    clearAfterPick: true,
    stayOpen: true,
    withType: !objectTypeCode,
  });

  function change(next: readonly string[]) {
    onChange?.(next.length > 0 ? next : null);
  }

  function remove(index: number) {
    const next = references.toSpliced(index, 1);
    // The button goes away with its entry, and with it the focus.
    const buttons = listRef.current?.querySelectorAll("button") ?? [];
    const neighbour = buttons[index + 1] ?? buttons[index - 1];
    (neighbour ?? searchRef.current)?.focus();
    change(next);
  }

  return (
    <PropertyFieldShell {...shellProps} multiline>
      {/* The linked objects. */}
      {entries.length > 0 && (
        <Stack
          component="ul"
          gap={4}
          m={0}
          p={0}
          ref={listRef}
          aria-label={label}
        >
          {entries.map(({ reference, object, error }, index) => (
            <Paper
              component="li"
              key={reference}
              withBorder
              pl="sm"
              pr={4}
              py={4}
              style={{ listStyle: "none" }}
            >
              <Group justify="space-between" wrap="nowrap" gap="xs">
                {/* The object, or the reference as text if it is unknown. */}
                <Stack gap={0} miw={0}>
                  {object ? (
                    <ObjectSummary
                      object={object}
                      link
                      withType={!objectTypeCode}
                    />
                  ) : (
                    <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                      {reference}
                    </Text>
                  )}
                  {error && (
                    <Text
                      size="xs"
                      c="danger"
                      style={{ overflowWrap: "anywhere" }}
                    >
                      {error}
                    </Text>
                  )}
                </Stack>
                <Tooltip label="Remove" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    flex="none"
                    aria-label={`Remove ${object?.code ?? reference}`}
                    onClick={() => remove(index)}
                  >
                    <IconX size={16} aria-hidden />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Paper>
          ))}
        </Stack>
      )}
      {/* Search for objects to add. */}
      <Select
        {...propertyInputProps(shellProps.inputId, {
          hint,
          error: failed ? OBJECT_SEARCH_TEXTS.failed : props.error,
          mandatory,
        })}
        {...selectProps}
        ref={searchRef}
        name={code}
        value={null}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={
          placeholder ??
          (objectTypeCode ? `Add ${objectTypeCode} objects` : "Add objects")
        }
      />
    </PropertyFieldShell>
  );
}
