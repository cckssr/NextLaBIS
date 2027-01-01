import { useState } from "react";

import type { ChoiceSource, LoadFilterChoices } from "@/lib/search/model";
import type { FilterChoice, FilterField } from "@/lib/search/searchFilters";

/**
 * Loads the choices of a filter when they are needed: there can be thousands of
 * collections. Until then, a field has only those that are chosen.
 */
export function useFilterChoices(onLoad: LoadFilterChoices) {
  const [loaded, setLoaded] = useState<
    Partial<Record<ChoiceSource, FilterChoice[] | "failed">>
  >({});

  /** Again after a failure, but only once at the same time. */
  async function loadChoices(source: ChoiceSource) {
    if (Array.isArray(loaded[source])) return;
    setLoaded((old) => ({ ...old, [source]: undefined }));
    const choices = await onLoad(source).catch(() => "failed" as const);
    setLoaded((old) => ({ ...old, [source]: choices }));
  }

  function withChoices(field: FilterField): FilterField {
    const choices = field.choiceSource && loaded[field.choiceSource];
    if (!choices) return field;
    if (choices === "failed") return { ...field, hasFailed: true };
    // One that is chosen can be missing in the list.
    const others = (field.choices ?? []).filter(
      ({ value }) => !choices.some((choice) => choice.value === value),
    );
    return {
      ...field,
      choices: [...others, ...choices],
      choiceSource: undefined,
    };
  }

  return { loadChoices, withChoices };
}
