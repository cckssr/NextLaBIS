"use client";

import { Input } from "@mantine/core";
import { useState } from "react";

import { toPlainText } from "@/lib/richText/richTextValue";
import { toViewHtml } from "@/lib/richText/safeHtml";
import { RichTextInput } from "@/components/shared/RichText/RichTextInput.client";
import { RichTextView } from "@/components/shared/RichText/RichTextView";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { propertyFieldIds, propertyInputProps } from "../base/propertyFieldIds";
import { SmallScreenSpoiler } from "../base/SmallScreenSpoiler.client";
import { usePropertyShellProps } from "../base/usePropertyShellProps";

/** An empty rich text shows no placeholder. */
export type RichTextPropertyFieldProps = Omit<
  PropertyFieldProps<string>,
  "placeholder"
>;

/**
 * Field for `MULTILINE_VARCHAR` properties with the `Word Processor` widget of
 * the ELN, whose value is HTML. View mode shows the formatted text, edit mode
 * [Shared/RichText/RichTextInput](?path=/docs/shared-richtext-richtextinput--docs).
 *
 * The value stays HTML that the ELN can edit. It is written only after a
 * change; text without markup is shown as paragraphs and becomes HTML with the
 * first change.
 *
 * Parse with `multilineVarcharCodec`.
 *
 * Decisions: Storybook page "Properties/Introduction", section Rich text.
 */
export function RichTextPropertyField(props: RichTextPropertyFieldProps) {
  const {
    label,
    value,
    onChange,
    onFocus,
    onBlur,
    hint,
    error,
    invalidValue,
    mandatory = false,
  } = props;
  const shellProps = usePropertyShellProps(props);
  const { inputId } = shellProps;
  const ids = propertyFieldIds(inputId);
  const text = invalidValue ?? value ?? "";

  // The editor reads its text once, so a value from outside starts a new one.
  const [reported, setReported] = useState(value);
  const [revision, setRevision] = useState(0);
  if (value !== reported) {
    setReported(value);
    setRevision(revision + 1);
  }

  const message = propertyInputProps(inputId, { hint, error, mandatory });
  const messageId = error ? ids.error : hint ? ids.hint : undefined;
  // While editing there is no copy button.
  const copied =
    shellProps.mode === "view" || shellProps.readOnly ? value : null;

  return (
    <PropertyFieldShell
      {...shellProps}
      multiline
      viewValue={
        text !== "" && (
          <SmallScreenSpoiler label={label}>
            <RichTextView value={text} />
          </SmallScreenSpoiler>
        )
      }
      copyText={
        // One that does not parse has none (decision 31); `value` is `null`.
        copied === null ? undefined : toPlainText(copied)
      }
      copyHtml={copied === null ? undefined : toViewHtml(copied)}
      onLabelClick={() => document.getElementById(inputId)?.focus()}
    >
      <Input.Wrapper
        description={message.description}
        descriptionProps={{ id: ids.hint }}
        error={message.error}
        errorProps={{ id: ids.error }}
        inputWrapperOrder={message.inputWrapperOrder}
      >
        <RichTextInput
          key={revision}
          id={inputId}
          label={label}
          labelledBy={ids.label}
          describedBy={messageId}
          invalid={Boolean(error)}
          required={mandatory}
          value={text}
          onChange={(next) => {
            setReported(next);
            onChange?.(next);
          }}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      </Input.Wrapper>
    </PropertyFieldShell>
  );
}
