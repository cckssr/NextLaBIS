"use client";

import {
  ActionIcon,
  Anchor,
  Box,
  Group,
  Loader,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Tree,
  UnstyledButton,
  useTree,
  type RenderTreeNodePayload,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  IconArrowLeft,
  IconChevronRight,
  IconFlask,
  IconSearch,
  IconStack2,
} from "@tabler/icons-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import {
  navigationLabel,
  type LoadNavigationChildren,
  type NavigationNode,
  type NavigationSort,
} from "../../lib/navigation/model";
import { entityHref } from "../../lib/utils/entityHref";
import {
  buildNavigationTree,
  LIST_PAGE_SIZE,
  navigationValue,
  type NavigationRow,
} from "./buildNavigationTree";
import classes from "./NavigationTree.module.css";
import { useNavigationChildren } from "./useNavigationChildren";

export interface NavigationTreeProps {
  /** Loads one level. Keep the function stable between renders. */
  loadChildren: LoadNavigationChildren;
  /**
   * From the space down to the current page. Its parents are opened, and it is
   * shown even if it is not among the first entries of its level.
   */
  currentPath?: readonly NavigationNode[];
  /** @default "changed" */
  defaultSort?: NavigationSort;
}

const SORT_OPTIONS: { value: NavigationSort; label: string }[] = [
  { value: "changed", label: "Changed" },
  { value: "created", label: "Created" },
  { value: "name", label: "Name" },
];

const NO_PATH: readonly NavigationNode[] = [];

/** Values of all parents on the path, so that its last node is visible. */
function parentValues(path: readonly NavigationNode[]) {
  return Object.fromEntries(
    path
      .slice(0, -1)
      .map((_, i) => [navigationValue(path.slice(0, i + 1)), true]),
  );
}

function isWithin(path: readonly NavigationNode[], list: NavigationNode[]) {
  return navigationValue(path.slice(0, list.length)) === navigationValue(list);
}

/**
 * Side navigation from the spaces down to the objects.
 *
 * - A level with many entries shows the first ones and "Show all". That opens
 *   the full list in place of the tree, with a filter and more details.
 * - The sort order applies to objects. Spaces, projects and collections stay
 *   sorted by name, so they keep their place.
 * - Only levels that are open are loaded.
 *
 * Client Component: open levels, filter and sort order are state.
 */
export function NavigationTree({
  loadChildren,
  currentPath = NO_PATH,
  defaultSort = "changed",
}: NavigationTreeProps) {
  const [sort, setSort] = useState(defaultSort);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    parentValues(currentPath),
  );
  /** Full lists that were opened, one inside the other. */
  const [lists, setLists] = useState<NavigationNode[][]>([]);
  const [filter, setFilter] = useState("");
  const [debouncedFilter] = useDebouncedValue(filter.trim(), 200);
  const [limit, setLimit] = useState(LIST_PAGE_SIZE);
  const sortLabelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);

  const listPath = useMemo(() => lists.at(-1) ?? [], [lists]);
  const listNode = listPath.at(-1);
  const currentId = currentPath.at(-1)?.permId;

  // Another page was opened.
  const currentValue = navigationValue(currentPath);
  const [shownValue, setShownValue] = useState(currentValue);
  if (shownValue !== currentValue) {
    setShownValue(currentValue);
    setExpanded({ ...expanded, ...parentValues(currentPath) });
    if (!isWithin(currentPath, listPath)) setLists([]);
  }

  const text = filter.trim() === "" ? "" : debouncedFilter;
  const build = useCallback(
    (results: Parameters<typeof buildNavigationTree>[0]["results"]) =>
      buildNavigationTree({
        results,
        expanded,
        sort,
        listPath,
        text,
        limit,
        currentPath,
      }),
    [expanded, sort, listPath, text, limit, currentPath],
  );
  const { model, retry } = useNavigationChildren(loadChildren, build);

  const tree = useTree({
    expandedState: expanded,
    // The tree reports only the nodes it shows; remember the others.
    onExpandedStateChange: (next) =>
      setExpanded((all) =>
        Object.entries(next).some(([key, open]) => open !== (all[key] ?? false))
          ? { ...all, ...next }
          : all,
      ),
    selectedState: [...model.rows].flatMap(([value, row]) =>
      row.type === "entity" && row.node.permId === currentId ? [value] : [],
    ),
  });

  function showList(next: NavigationNode[][]) {
    setLists(next);
    setFilter("");
    setLimit(LIST_PAGE_SIZE);
  }

  // The button that switched the view is gone afterwards; keep the focus here.
  const previousDepth = useRef(lists.length);
  useEffect(() => {
    if (previousDepth.current === lists.length) return;
    const opened = previousDepth.current < lists.length;
    previousDepth.current = lists.length;
    const { activeElement } = document;
    const focusIsElsewhere =
      activeElement !== document.body &&
      !rootRef.current?.contains(activeElement);
    if (focusIsElsewhere) return;
    if (opened) filterRef.current?.focus();
    else {
      rootRef.current
        ?.querySelector<HTMLElement>("[role=treeitem]")
        ?.focus({ preventScroll: true });
    }
  }, [lists.length]);

  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const item = event.target as HTMLElement;
    if (event.key !== "Enter" || item.role !== "treeitem") return;
    event.preventDefault();
    item.querySelector<HTMLElement>("[data-row-action]")?.click();
  }

  function renderRow({
    node,
    expanded: open,
    ...payload
  }: RenderTreeNodePayload) {
    const row = model.rows.get(node.value);
    return (
      <Box
        {...payload.elementProps}
        className={`${payload.elementProps.className} ${classes.row}`}
      >
        {row && renderContent(row, open, payload)}
      </Box>
    );
  }

  function renderContent(
    row: NavigationRow,
    open: boolean,
    {
      hasChildren,
      level,
      tree: { toggleExpanded },
      elementProps,
    }: Pick<
      RenderTreeNodePayload,
      "hasChildren" | "level" | "tree" | "elementProps"
    >,
  ) {
    if (row.type === "entity") {
      const { node } = row;
      const label = navigationLabel(node);
      const KindIcon =
        node.kind === "OBJECT"
          ? IconFlask
          : node.kind === "COLLECTION"
            ? IconStack2
            : null;
      return (
        <>
          {hasChildren ? (
            <ActionIcon
              variant="transparent"
              c="dimmed"
              size={20}
              tabIndex={-1}
              aria-label={`${open ? "Close" : "Open"} ${label}`}
              onClick={() => toggleExpanded(elementProps["data-value"])}
            >
              <IconChevronRight
                size={14}
                className={classes.chevron}
                data-open={open || undefined}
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
            data-row-action
          >
            {KindIcon && (
              <KindIcon size={14} className={classes.icon} aria-hidden />
            )}
            <span className={classes.text}>
              <span className={classes.label}>{label}</span>
              {listNode && level === 1 && node.kind === "OBJECT" && (
                <Text span size="xs" c="dimmed">
                  {node.code} · {sort === "created" ? "created" : "changed"}{" "}
                  {(sort === "created"
                    ? node.registrationDate
                    : node.modificationDate
                  )
                    .toISOString()
                    .slice(0, 10)}
                </Text>
              )}
            </span>
          </UnstyledButton>
        </>
      );
    }

    if (row.type === "loading") {
      return <Loader size={14} ml={24} my={5} aria-label="Loading" />;
    }
    if (row.type === "empty") {
      return (
        <Text size="sm" c="dimmed" pl={24}>
          {row.text}
        </Text>
      );
    }
    const action = {
      showAll: () => row.type === "showAll" && showList([...lists, row.path]),
      loadMore: () => setLimit(limit + LIST_PAGE_SIZE),
      error: () => row.type === "error" && retry(row.query),
    }[row.type];
    return (
      <Group gap="xs" pl={24}>
        {row.type === "error" && (
          <Text size="sm" c="var(--mantine-color-error)" role="alert">
            Could not be loaded.
          </Text>
        )}
        <Anchor
          component="button"
          type="button"
          size="sm"
          c="dimmed"
          underline="always"
          tabIndex={-1}
          onClick={action}
          data-row-action
        >
          {row.type === "showAll"
            ? `Show all ${row.total}`
            : row.type === "loadMore"
              ? `Load more (${row.remaining} left)`
              : "Retry"}
        </Anchor>
      </Group>
    );
  }

  const parentsLabel = listPath.slice(0, -1).map(navigationLabel).join(" / ");

  return (
    <Stack gap="xs" ref={rootRef}>
      {listNode && (
        <>
          <Group gap={4} wrap="nowrap" align="flex-start">
            <ActionIcon
              variant="subtle"
              color="gray"
              aria-label="Back to the tree"
              onClick={() => showList(lists.slice(0, -1))}
            >
              <IconArrowLeft size={16} />
            </ActionIcon>
            <div className={classes.listTitle}>
              <Text size="xs" c="dimmed" truncate title={parentsLabel}>
                {parentsLabel}
              </Text>
              <Anchor
                component={Link}
                href={entityHref(listNode.kind, listNode.permId)}
                c="inherit"
                fw={600}
              >
                {navigationLabel(listNode)}
              </Anchor>
            </div>
          </Group>
          <TextInput
            ref={filterRef}
            type="search"
            size="xs"
            aria-label={`Filter ${navigationLabel(listNode)}`}
            placeholder="Filter by name or code"
            leftSection={<IconSearch size={14} aria-hidden />}
            value={filter}
            onChange={(event) => {
              setFilter(event.currentTarget.value);
              setLimit(LIST_PAGE_SIZE);
            }}
          />
        </>
      )}
      <Group gap="xs" wrap="nowrap">
        <Text size="xs" c="dimmed" id={sortLabelId}>
          Sort
        </Text>
        <SegmentedControl
          size="xs"
          fullWidth
          flex={1}
          aria-labelledby={sortLabelId}
          data={SORT_OPTIONS}
          value={sort}
          onChange={(value) => setSort(value as NavigationSort)}
        />
      </Group>
      <Tree
        key={navigationValue(listPath)}
        aria-label={listNode ? navigationLabel(listNode) : "Spaces"}
        data={model.data}
        tree={tree}
        levelOffset={16}
        expandOnClick={false}
        allowRangeSelection={false}
        renderNode={renderRow}
        onKeyDown={handleKeyDown}
      />
    </Stack>
  );
}
