"use client";

import { Alert, Button, Group, VisuallyHidden } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { RichTextEditor as MantineEditor } from "@mantine/tiptap";
import { useId, useRef, useState } from "react";

import classes from "./RichText.module.css";
import type { RichTextInputProps } from "./RichTextInput.client";
import { RichTextLinkBubble } from "./RichTextLinkBubble.client";
import { RichTextToolbar } from "./RichTextToolbar.client";
import { RichTextView } from "./RichTextView.client";
import { useRichTextEditor } from "./useRichTextEditor";

/** One notification, however many images were pasted. */
const IMAGES_NOTIFICATION = "rich-text-images";

function showImagesRejected() {
  notifications.show({
    id: IMAGES_NOTIFICATION,
    color: "warning",
    title: "Images are not supported yet",
    message: "Add the image in the openBIS ELN. It is then shown here as well.",
  });
}

/**
 * The editor behind
 * [RichTextInput](?path=/docs/shared-richtext-richtextinput--docs), which
 * loads it on demand; use that one.
 *
 * A text with formatting that the editor cannot keep is not opened at once:
 * it is shown with a note that names what a change would remove, and the user
 * decides.
 */
export function RichTextEditor({
  value,
  onChange,
  onFocus,
  onBlur,
  id,
  label,
  labelledBy,
  describedBy,
  invalid = false,
  required = false,
  autoFocus = false,
  objectForm,
}: RichTextInputProps) {
  const keysId = useId();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [acceptsLoss, setAcceptsLoss] = useState(false);

  const openLinkForm = () =>
    toolbarRef.current
      ?.querySelector<HTMLElement>("[data-link-button]")
      ?.click();

  const { editor, lost } = useRichTextEditor({
    value,
    autoFocus,
    onChange,
    onFocus,
    onBlur,
    onImagesRejected: showImagesRejected,
    onToolbarKey: () =>
      toolbarRef.current
        ?.querySelector<HTMLElement>(
          "[data-toolbar-toggle][tabindex='0']:enabled",
        )
        ?.focus(),
    onLinkKey: openLinkForm,
    attributes: {
      id,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy ? `${describedBy} ${keysId}` : keysId,
      ...(invalid && { "aria-invalid": "true" }),
      ...(required && { "aria-required": "true" }),
    },
  });

  if (lost.length > 0 && !acceptsLoss) {
    return (
      <div className={classes.frame} data-invalid={invalid || undefined}>
        {/* What an edit would remove, and the way to edit nevertheless. */}
        <Alert color="warning" radius={0} p="xs">
          <Group gap="xs">
            <span>
              This text contains {lost.join(", ")}. Editing it here would remove
              that.
            </span>
            <Button
              size="compact-sm"
              variant="default"
              onClick={() => {
                setAcceptsLoss(true);
                // The text is in the page only after this render.
                setTimeout(() => editor.commands.focus());
              }}
            >
              Edit anyway
            </Button>
          </Group>
        </Alert>
        <div className={classes.reading}>
          <RichTextView value={value} />
        </div>
      </div>
    );
  }

  return (
    <MantineEditor
      editor={editor}
      variant="subtle"
      className={classes.frame}
      data-invalid={invalid || undefined}
    >
      <RichTextToolbar
        ref={toolbarRef}
        editor={editor}
        label={label}
        objectForm={objectForm}
      />
      <MantineEditor.Content className={classes.text} />
      {/* Address of the link at the cursor, with buttons for it. */}
      <RichTextLinkBubble editor={editor} onEdit={openLinkForm} />
      {/* Keys that a screen reader user cannot guess. */}
      <VisuallyHidden id={keysId}>
        Alt+F10 opens the formatting toolbar. In a list or table, press Escape
        and then Tab to leave the text.
      </VisuallyHidden>
    </MantineEditor>
  );
}
