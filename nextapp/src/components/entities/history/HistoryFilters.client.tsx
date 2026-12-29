"use client";

import { Chip, Group, Loader, Select } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import {
  HISTORY_CATEGORIES,
  HISTORY_STEP,
  historyHref,
} from "@/lib/history/historyView";
import type {
  EntityHistory,
  HistoryCategory,
  HistoryView,
} from "@/lib/history/model";
import { formatUserName } from "@/lib/utils/userFunctions";

export interface HistoryFiltersProps {
  history: Pick<
    EntityHistory,
    "kind" | "permId" | "counts" | "fields" | "people"
  >;
  /** The filters with which it was loaded. */
  view: HistoryView;
}

const CATEGORY_LABELS: Record<HistoryCategory, string> = {
  properties: "Properties",
  relations: "Relations",
  moves: "Moves",
  contents: "Contents",
  datasets: "Datasets",
  comments: "Comments",
};

/**
 * Filters of a history: which kinds of changes, which property, and by whom.
 * They are in the address of the page, so a filtered history can be shared.
 * Filters that would change nothing are left out.
 */
export function HistoryFilters({ history, view }: HistoryFiltersProps) {
  const router = useRouter();
  const [isLoading, startLoading] = useTransition();
  // The controls react at once, the timeline follows from the server.
  const [shown, setShown] = useOptimistic(view);
  const { kind, permId, counts, fields, people } = history;
  const categories = HISTORY_CATEGORIES.filter((category) => counts[category]);

  function change(patch: Partial<HistoryView>) {
    const next = { ...shown, ...patch, limit: HISTORY_STEP };
    startLoading(() => {
      setShown(next);
      router.replace(historyHref(kind, permId, next), { scroll: false });
    });
  }

  if (categories.length < 2 && fields.length === 0 && people.length < 2)
    return null;

  return (
    <Group gap="sm" justify="space-between">
      {/* Kinds of changes; of one property, there is only one kind. */}
      {categories.length > 1 && (
        <Group gap={6} role="group" aria-label="Changes to show">
          {categories.map((category) => (
            <Chip
              key={category}
              size="xs"
              variant="outline"
              color="gray"
              disabled={shown.field !== null}
              checked={!shown.hidden.includes(category)}
              onChange={(checked) =>
                change({
                  hidden: checked
                    ? shown.hidden.filter((other) => other !== category)
                    : [...shown.hidden, category],
                })
              }
            >
              {`${CATEGORY_LABELS[category]} (${counts[category]})`}
            </Chip>
          ))}
        </Group>
      )}
      {/* One property, and one person. */}
      <Group gap="xs" flex="1 1 290px" justify="flex-end">
        {isLoading && <Loader size="xs" aria-label="Loading" />}
        {fields.length > 0 && (
          <Select
            size="xs"
            flex="1 1 140px"
            maw={190}
            aria-label="Property"
            placeholder="All properties"
            data={fields.map(({ code, label }) => ({ value: code, label }))}
            value={shown.field}
            onChange={(field) => change({ field })}
            searchable
            clearable
          />
        )}
        {people.length > 1 && (
          <Select
            size="xs"
            flex="1 1 140px"
            maw={190}
            aria-label="Person"
            placeholder="All people"
            data={people.map((person) => ({
              value: person.userId,
              label: formatUserName(person),
            }))}
            value={shown.personId}
            onChange={(personId) => change({ personId })}
            searchable
            clearable
          />
        )}
      </Group>
    </Group>
  );
}
