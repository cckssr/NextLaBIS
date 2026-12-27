"use client";

import {
  ActionIcon,
  Anchor,
  Box,
  Group,
  Highlight,
  Loader,
  Text,
  Tree,
  UnstyledButton,
  type RenderTreeNodePayload,
  type TreeNodeData,
} from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { KeyboardEvent, ReactNode } from "react";

import {
  navigationKey,
  navigationLabel,
  type NavigationNode,
  type NavigationSort,
} from "@/lib/navigation/model";
import { entityHref } from "@/lib/utils/entityHref";
import { labelWithCode } from "@/lib/utils/labelWithCode";
import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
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
  detailsDate?: Exclude<NavigationSort["by"], "name">;
  /** Opens a whole level, with the filter it is shown with. */
  onShowAll?: (path: NavigationNode[], filter: string) => void;
  /** Called when the page of an entity is opened. */
  onOpenPage?: () => void;
  /** The current page is something of the marked entity that has no row. */
  currentIsOwner?: boolean;
}

/** The same rule as in `selectNavigationChildren`. */
const highlight = { component: "span", accentInsensitive: false } as const;

function includes(value: string, text: string) {
  return value.toLowerCase().includes(text.toLowerCase());
}

/** Keeps keys and clicks in a control from moving through the tree. */
function stopTreeKeys(event: KeyboardEvent) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
    event.stopPropagation();
  }
}

/** Enter follows the row: opens its page or runs its action. */
function handleTreeKeyDown(event: KeyboardEvent<HTMLUListElement>) {
  const item = event.target as HTMLElement;
  if (event.key !== "Enter" || item.role !== "treeitem") return;
  event.preventDefault();
  item.querySelector<HTMLElement>("[data-row-action]")?.click();
}

function EntityIcon({ kind }: Pick<NavigationNode, "kind">) {
  const Icon = ENTITY_KIND_ICONS[kind];
  return <Icon size={14} className={classes.icon} aria-hidden />;
}

/**
 * The rows of the side navigation: entities as links, and per level "Show
 * more" and the states empty, loading and error.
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
  currentIsOwner = false,
}: NavigationRowsProps) {
  const { model, tree, currentKey, text, setLength, retry } = controller;

  function renderEntity(
    node: NavigationNode,
    value: string,
    { expanded, hasChildren, level }: RenderTreeNodePayload,
  ) {
    const label = navigationLabel(node);
    const date =
      detailsDate === "created" ? node.registrationDate : node.modificationDate;
    const hasDetails =
      detailsDate !== undefined && level === 1 && node.kind === "OBJECT";
    let details: string | undefined;
    if (hasDetails) {
      details = `${node.code} · ${detailsDate} ${date.toISOString().slice(0, 10)}`;
    } else if (text && !includes(label, text) && includes(node.code, text)) {
      details = node.code;
    }
    return (
      <>
        {/* Arrow, opens and closes the children. */}
        {hasChildren ? (
          <ActionIcon
            className={classes.toggle}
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
        {/* Icon and name, link to the page. */}
        <UnstyledButton
          component={Link}
          href={entityHref(node.kind, node.permId)}
          className={classes.link}
          tabIndex={-1}
          title={labelWithCode(label, node.code)}
          aria-current={
            navigationKey(node) === currentKey
              ? currentIsOwner
                ? "true"
                : "page"
              : undefined
          }
          onClick={onOpenPage}
          data-row-action
        >
          <EntityIcon kind={node.kind} />
          <span className={classes.text}>
            {/* The clamped box would put every direct child on its own line. */}
            <span className={classes.label}>
              <Highlight {...highlight} inherit highlight={text}>
                {label}
              </Highlight>
            </span>
            {/* Code and date, or the code that matches the filter. */}
            {details && (
              <Highlight {...highlight} size="xs" c="dimmed" highlight={text}>
                {details}
              </Highlight>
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
      case "more":
        return (
          <Group gap="sm">
            {renderAction(`Show ${row.step} more`, () =>
              setLength(row.level, row.nextShown),
            )}
            {row.canShowAll &&
              onShowAll &&
              renderAction(`Show all ${row.total}`, () =>
                onShowAll(row.path, row.text),
              )}
          </Group>
        );
      case "error":
        return (
          <Group gap="xs">
            <Text size="sm" c="danger" role="alert">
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
