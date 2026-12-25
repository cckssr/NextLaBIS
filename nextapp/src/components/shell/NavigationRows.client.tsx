"use client";

import {
  ActionIcon,
  Anchor,
  Box,
  Group,
  Loader,
  Text,
  TextInput,
  Tree,
  UnstyledButton,
  type RenderTreeNodePayload,
  type TreeNodeData,
} from "@mantine/core";
import {
  IconChevronRight,
  IconFlask,
  IconSearch,
  IconStack2,
} from "@tabler/icons-react";
import Link from "next/link";
import type { KeyboardEvent, ReactNode } from "react";

import {
  navigationLabel,
  type NavigationNode,
  type NavigationSort,
} from "../../lib/navigation/model";
import { entityHref } from "../../lib/utils/entityHref";
import type { NavigationRow } from "./buildNavigationTree";
import classes from "./NavigationRows.module.css";
import type { NavigationTreeController } from "./useNavigationTree";

export interface NavigationRowsProps {
  /** Result of `useNavigationTree`. */
  controller: NavigationTreeController;
  /**
   * Nodes to show, if not all of the controller. Keep the array stable
   * between renders.
   */
  data?: TreeNodeData[];
  "aria-label": string;
  /** Shows code and this date below the objects of the first level. */
  detailsDate?: Exclude<NavigationSort, "name">;
  /** Opens a whole level, with the filter that is set on it. */
  onShowAll?: (path: NavigationNode[], filter: string) => void;
  /** Called when the page of an entity is opened. */
  onOpenPage?: () => void;
}

/** Keeps keys and clicks in a control from moving through the tree. */
function stopTreeKeys(event: KeyboardEvent) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
    event.stopPropagation();
  }
}

/** Enter follows the row: opens its page, runs its action or enters it. */
function handleTreeKeyDown(event: KeyboardEvent<HTMLUListElement>) {
  const item = event.target as HTMLElement;
  if (event.key !== "Enter" || item.role !== "treeitem") return;
  event.preventDefault();
  const action = item.querySelector<HTMLElement>("[data-row-action]");
  if (action instanceof HTMLInputElement) action.focus();
  else action?.click();
}

function EntityIcon({ kind }: Pick<NavigationNode, "kind">) {
  if (kind !== "OBJECT" && kind !== "COLLECTION") return null;
  const Icon = kind === "OBJECT" ? IconFlask : IconStack2;
  return <Icon size={14} className={classes.icon} aria-hidden />;
}

/**
 * The rows of the side navigation: entities as links, and per level the
 * filter, "Show more" and the states empty, loading and error.
 *
 * Client Component: reacts to clicks and keys.
 */
export function NavigationRows({
  controller,
  data = controller.model.data,
  "aria-label": ariaLabel,
  detailsDate,
  onShowAll,
  onOpenPage,
}: NavigationRowsProps) {
  const { model, tree, currentId, filters, setFilter, setLength, retry } =
    controller;

  function renderEntity(
    node: NavigationNode,
    value: string,
    { expanded, hasChildren, level }: RenderTreeNodePayload,
  ) {
    const label = navigationLabel(node);
    const date =
      detailsDate === "created" ? node.registrationDate : node.modificationDate;
    return (
      <>
        {hasChildren ? (
          <ActionIcon
            variant="transparent"
            c="dimmed"
            size={20}
            tabIndex={-1}
            aria-label={`${expanded ? "Close" : "Open"} ${label}`}
            onClick={() => tree.toggleExpanded(value)}
          >
            <IconChevronRight
              size={14}
              className={classes.chevron}
              data-open={expanded || undefined}
            />
          </ActionIcon>
        ) : (
          <span className={classes.noChevron} />
        )}
        <UnstyledButton
          component={Link}
          href={entityHref(node.kind, node.permId)}
          className={classes.link}
          tabIndex={-1}
          title={label === node.code ? label : `${label} (${node.code})`}
          aria-current={node.permId === currentId ? "page" : undefined}
          onClick={onOpenPage}
          data-row-action
        >
          <EntityIcon kind={node.kind} />
          <span className={classes.text}>
            <span className={classes.label}>{label}</span>
            {detailsDate && level === 1 && node.kind === "OBJECT" && (
              <Text span size="xs" c="dimmed">
                {node.code} · {detailsDate} {date.toISOString().slice(0, 10)}
              </Text>
            )}
          </span>
        </UnstyledButton>
      </>
    );
  }

  function renderAction(label: string, onClick: () => void) {
    return (
      <Anchor
        component="button"
        type="button"
        size="sm"
        c="dimmed"
        underline="always"
        onClick={onClick}
        onKeyDown={stopTreeKeys}
        data-row-action
      >
        {label}
      </Anchor>
    );
  }

  function renderOther(
    row: Exclude<NavigationRow, { type: "entity" }>,
  ): ReactNode {
    switch (row.type) {
      case "filter":
        return (
          <TextInput
            type="search"
            size="xs"
            flex={1}
            aria-label={`Filter ${row.label}`}
            placeholder="Filter"
            leftSection={<IconSearch size={14} aria-hidden />}
            value={filters[row.level] ?? ""}
            onChange={(event) =>
              setFilter(row.level, event.currentTarget.value)
            }
            // The row would take the focus.
            onClick={(event) => event.stopPropagation()}
            onKeyDown={stopTreeKeys}
            data-row-action
          />
        );
      case "more":
        return (
          <Group gap="sm">
            {renderAction(`Show ${row.step} more`, () =>
              setLength(row.level, row.nextShown),
            )}
            {row.canShowAll &&
              onShowAll &&
              renderAction(`Show all ${row.total}`, () =>
                onShowAll(row.path, filters[row.level] ?? ""),
              )}
          </Group>
        );
      case "error":
        return (
          <Group gap="xs">
            <Text size="sm" c="var(--mantine-color-error)" role="alert">
              Could not be loaded.
            </Text>
            {renderAction("Retry", () => retry(row.query))}
          </Group>
        );
      case "empty":
        return (
          <Text size="sm" c="dimmed">
            {row.text}
          </Text>
        );
      case "loading":
        return <Loader size={14} my={3} aria-label="Loading" />;
    }
  }

  function renderRow(payload: RenderTreeNodePayload) {
    const { node, elementProps } = payload;
    const row = model.rows.get(node.value);
    if (!row) return null;
    return (
      <Box
        {...elementProps}
        className={`${elementProps.className} ${classes.row}`}
      >
        {row.type === "entity" ? (
          renderEntity(row.node, node.value, payload)
        ) : (
          <>
            <span className={classes.noChevron} />
            {renderOther(row)}
          </>
        )}
      </Box>
    );
  }

  return (
    <Tree
      aria-label={ariaLabel}
      data={data}
      tree={tree}
      levelOffset={16}
      expandOnClick={false}
      allowRangeSelection={false}
      renderNode={renderRow}
      onKeyDown={handleTreeKeyDown}
    />
  );
}
