import type { RefObject } from "react";

import { codeFromFieldKey } from "@/lib/properties/form/formValues";
import { revealInSections } from "@/components/shared/CollapsibleSection/sectionEvents";

/** First control of a field, skipping hidden inputs; the last is rich text. */
const CONTROL =
  "input:not([type=hidden]), textarea, [contenteditable=true][role=textbox]";

/**
 * Moves the focus within a property form, e.g. when the edit bar leads to a
 * field. A collapsed section on the way opens. Fields are found by the
 * `data-` attributes that `PropertyFieldGrid` sets.
 */
export function usePropertyFocus(formRef: RefObject<HTMLElement | null>) {
  /** Focuses the form itself, when the focused control is gone. */
  function focusForm() {
    if (!formRef.current) return;
    revealInSections(formRef.current);
    formRef.current.focus({ preventScroll: true });
  }

  /** Focuses the first field that matches; `false` if there is none. */
  function focusMatch(selector: string): boolean {
    const field = formRef.current?.querySelector(selector);
    if (!field) return false;
    revealInSections(field);
    field.querySelector<HTMLElement>(CONTROL)?.focus({ preventScroll: true });
    field.scrollIntoView({ block: "nearest" });
    return true;
  }

  const focusFirstError = () =>
    focusMatch("[data-invalid]") || focusMatch("[data-conflict]");

  const focusField = (key: string) =>
    focusMatch(`[data-property="${CSS.escape(codeFromFieldKey(key))}"]`);

  return { focusForm, focusFirstError, focusField };
}
