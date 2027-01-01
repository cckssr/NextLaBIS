"use client";

import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { useSessionStorage } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import {
  useContext,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
} from "react";

import { normalizeCommentText } from "@/lib/comments/commentLog";
import { COMMENT_FAILED, requestComment } from "@/lib/comments/commentRequests";
import type {
  AddComment,
  CommentableKind,
  EntityComment,
} from "@/lib/comments/model";
import type { ActionFailure } from "@/lib/entities/entityActions";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { formatCount } from "@/lib/utils/pluralize";
import { formatUserName } from "@/lib/utils/userFunctions";
import { ErrorCode } from "@/components/shared/ErrorCode/ErrorCode.client";
import { KeepEditModeContext } from "../page/keepEditModeContext";
import classes from "./EntityComments.module.css";

/** Of a longer log, only the last ones show at first. */
const LATEST_COMMENTS = 10;

export interface EntityCommentsProps {
  kind: CommentableKind;
  permId: string;
  /** Oldest first. */
  comments: readonly EntityComment[];
  /** Whether the user can write one. */
  canAdd: boolean;
  /** Adds a comment; without it, the server does. */
  onAdd?: AddComment;
}

/** Who wrote it and when, and the text with its line breaks. */
function Comment({ author, date, text }: EntityComment) {
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  return (
    <li>
      <Group gap="xs" align="baseline">
        <Text size="sm" fw={500} className={classes.text}>
          {formatUserName(author) || "Unknown user"}
        </Text>
        <Text size="xs" c="dimmed">
          {date ? (
            <time dateTime={date.toISOString()}>
              {formatInstantForDisplay(date, locale, timeZone)}
            </time>
          ) : (
            "Unknown date"
          )}
        </Text>
      </Group>
      <Text size="sm" className={classes.text}>
        {text}
      </Text>
    </li>
  );
}

/**
 * The comments of a collection, an object, or a dataset, and a field to add
 * one. They are the *Comments Log* of the openBIS ELN, so both show the same.
 *
 * - The order is that of the ELN, oldest first. Of a long log, the last ones
 *   show at first.
 * - A comment is saved at once, not with the changes of the edit mode, and
 *   works while the page is being edited, too.
 * - Comments cannot be changed or deleted, as in the ELN.
 * - Text that was not sent stays in the browser tab, also after leaving the
 *   page.
 */
export function EntityComments({
  kind,
  permId,
  comments,
  canAdd,
  onAdd = requestComment,
}: EntityCommentsProps) {
  const router = useRouter();
  const keepEditMode = useContext(KeepEditModeContext);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [allShown, setAllShown] = useState(false);
  const [draft, setDraft, removeDraft] = useSessionStorage({
    key: `nextlabis:comment:${kind}:${permId}`,
    defaultValue: "",
  });
  const [failure, setFailure] = useState<Omit<ActionFailure, "ok"> | null>(
    null,
  );
  const [isSending, setSending] = useState(false);
  const [isReloading, startReloading] = useTransition();
  const isBusy = isSending || isReloading;
  const isEmpty = normalizeCommentText(draft) === "";

  const hiddenCount = allShown
    ? 0
    : Math.max(0, comments.length - LATEST_COMMENTS);

  async function handleAdd() {
    if (isBusy || isEmpty) return;
    setFailure(null);
    setSending(true);
    const result = await onAdd(kind, permId, draft).catch(
      () => ({ ok: false, error: COMMENT_FAILED }) as const,
    );
    setSending(false);
    // The button is disabled now and would lose the focus.
    inputRef.current?.focus();
    if (!result.ok) {
      setFailure(result);
      return;
    }
    removeDraft();
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message: "Comment added",
    });
    if (result.modificationDate !== null)
      keepEditMode?.(result.modificationDate);
    startReloading(() => router.refresh());
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    void handleAdd();
  }

  function handleShowAll() {
    setAllShown(true);
    // The button is gone.
    listRef.current?.focus({ preventScroll: true });
  }

  return (
    <Stack gap="md">
      {/* Shows the older comments of a long log. */}
      {hiddenCount > 0 && (
        <Button
          variant="subtle"
          size="compact-sm"
          // The text starts where the comments do.
          ml={-8}
          className={classes.showAll}
          onClick={handleShowAll}
        >
          {`Show ${formatCount(hiddenCount, "earlier comment")}`}
        </Button>
      )}
      {/* The comments, oldest first. */}
      {comments.length > 0 && (
        <ol
          ref={listRef}
          tabIndex={-1}
          aria-label="Comments"
          className={classes.list}
        >
          {comments.slice(hiddenCount).map((comment, index) => (
            <Comment key={hiddenCount + index} {...comment} />
          ))}
        </ol>
      )}
      {/* Field for a new one; Ctrl/Cmd+Enter sends it, too. */}
      {canAdd && (
        <Group align="flex-start" gap="sm" className={classes.form}>
          <Textarea
            ref={inputRef}
            className={classes.input}
            aria-label="New comment"
            placeholder="Write a comment"
            autosize
            minRows={1}
            maxRows={12}
            value={draft}
            readOnly={isBusy}
            error={failure?.error}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={handleKeyDown}
          />
          <Button
            variant="default"
            loading={isBusy}
            disabled={isEmpty}
            onClick={handleAdd}
          >
            Add comment
          </Button>
        </Group>
      )}
      {/* Code of an error on the server; its text is at the field. */}
      <ErrorCode code={failure?.errorCode} />
    </Stack>
  );
}
