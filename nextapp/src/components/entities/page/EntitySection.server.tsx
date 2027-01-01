import { Alert, Text } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import type { ReactNode } from "react";

import { CollapsibleSection } from "@/components/shared/CollapsibleSection/CollapsibleSection.client";

export interface EntitySectionProps {
  /** Id of the heading and anchor of the section; unique on the page. */
  id: string;
  title: string;
  /** Number of entries; with `0` the content is left out. */
  count?: number;
  /**
   * The content can be filled in edit mode, so it is there without entries,
   * too. @default false
   */
  editable?: boolean;
  /** Shown without entries, if it says more than the `(0)` in the heading. */
  emptyText?: string;
  /** The content could not be loaded: shown instead of it, never as empty. */
  error?: string;
  /** Next to the heading, e.g. the button that starts editing. */
  actions?: ReactNode;
  children?: ReactNode;
}

/**
 * One section of an entity page: heading with the number of entries, and the
 * content or the reason why there is none. Every section goes through it, so
 * empty and failed sections look the same on all pages. The heading opens and
 * closes the content.
 */
export function EntitySection({
  id,
  title,
  count,
  editable = false,
  emptyText,
  error,
  actions,
  children,
}: EntitySectionProps) {
  return (
    <CollapsibleSection
      id={id}
      order={2}
      size="h3"
      title={
        <>
          {title}
          {count !== undefined && !error && (
            <>
              {" "}
              <Text span inherit c="dimmed">
                {`(${count})`}
              </Text>
            </>
          )}
        </>
      }
      actions={actions}
      // An error has to be seen, and an empty section is only its heading.
      collapsible={!error && count !== 0}
    >
      {/* Instead of the content: why it could not be loaded, or why it is empty. */}
      {error ? (
        <Alert
          color="danger"
          icon={<IconAlertCircle aria-hidden />}
          title="Could not be loaded"
          style={{ overflowWrap: "anywhere" }}
        >
          {error}
        </Alert>
      ) : count === 0 && !editable ? (
        emptyText && (
          <Text size="sm" c="dimmed">
            {emptyText}
          </Text>
        )
      ) : (
        children
      )}
    </CollapsibleSection>
  );
}
