"use client";

import {
  Anchor,
  Button,
  Checkbox,
  Group,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconRestore, IconTrashX } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useDeferredValue,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  SortableTable,
  type ColumnDef,
} from "@/components/shared/SortableTable/SortableTable.client";
import type {
  ActionFailure,
  RestoreDeletion,
} from "@/lib/entities/entityActions";
import {
  requestFinalDeletion,
  requestRestore,
} from "@/lib/entities/entityActionRequests";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { formatInstantForDisplay } from "@/lib/properties/format/dateTime";
import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import {
  describeContents,
  filterTrash,
  getCode,
  getEntryName,
  getPlace,
  getSpaceCodes,
  TRASH_KINDS,
  type DeleteForGood,
  type TrashEntry,
} from "@/lib/trash/trash";
import { entityHref } from "@/lib/utils/entityHref";
import { formatCount } from "@/lib/utils/pluralize";
import { DeleteForGoodDialog } from "./DeleteForGoodDialog.client";
import { SettingsFailure } from "./SettingsFailure.client";
import { TypeListFilter } from "./TypeListFilter.client";
import { useAddressState } from "./useAddressState";

export interface TrashListProps {
  /** The latest deletion first. */
  entries: readonly TrashEntry[];
  /** By default the server does both. */
  onRestore?: RestoreDeletion;
  onDelete?: DeleteForGood;
}

const KIND_CHOICES = TRASH_KINDS.map((kind) => ({
  value: kind,
  label: `${ENTITY_KIND_LABELS[kind]}s`,
}));

/** The values without repetitions, e.g. the types of all deleted entities. */
const listOnce = (values: string[]) =>
  [...new Set(values)].filter(Boolean).join(", ");

/** A value, and more about it below. */
function TwoLines({ first, second }: { first: string; second: string }) {
  return (
    <div style={{ overflowWrap: "anywhere" }}>
      <Text size="sm">{first}</Text>
      {second && (
        <Text size="xs" c="dimmed">
          {second}
        </Text>
      )}
    </div>
  );
}

/** More links than these would fill a notification. */
const MAX_LINKS = 3;

/** What is back, with the way there. */
function RestoredNotice({ entries }: { entries: readonly TrashEntry[] }) {
  const entities = entries.flatMap(({ deleted }) => deleted);
  if (entities.length > MAX_LINKS)
    return `${formatCount(entries.length, "entry", "entries")} restored`;
  return (
    <span style={{ overflowWrap: "anywhere" }}>
      {entities.map((entity, index) => (
        <Fragment key={entity.permId}>
          {index > 0 && ", "}
          <Anchor
            component={Link}
            href={entityHref(entity.kind, entity.permId)}
            inherit
          >
            {getCode(entity)}
          </Anchor>
        </Fragment>
      ))}{" "}
      restored
    </span>
  );
}

/** Everything in the trash, to restore it or to delete it for good. */
export function TrashList({
  entries,
  onRestore = requestRestore,
  onDelete = requestFinalDeletion,
}: TrashListProps) {
  const router = useRouter();
  const locale = useDisplayLocale();
  const timeZone = useDisplayTimeZone();
  const address = useAddressState();
  const text = address.get("q") ?? "";
  const space = address.get("space");
  const kind = address.get("kind");
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [dialogOpened, dialog] = useDisclosure();
  const [restoring, setRestoring] = useState(false);
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  // Typing goes on while a long list is drawn.
  const shownText = useDeferredValue(text);

  const shown = useMemo(
    () => filterTrash(entries, { text: shownText, space, kind }),
    [entries, shownText, space, kind],
  );
  const rows = useMemo(
    () =>
      shown.map((entry) => ({
        id: entry.id,
        name: getEntryName(entry),
        kind: listOnce(entry.deleted.map((e) => ENTITY_KIND_LABELS[e.kind])),
        type: listOnce(entry.deleted.map((e) => e.typeCode)),
        details: [
          listOnce(entry.deleted.map(getPlace)),
          describeContents(entry) && `with ${describeContents(entry)}`,
        ]
          .filter(Boolean)
          .join(", "),
        reason: entry.reason,
        // Sorts correctly as text, unlike the date as shown.
        date: entry.date.toISOString(),
        dateText: formatInstantForDisplay(entry.date, locale, timeZone),
      })),
    [shown, locale, timeZone],
  );

  // What the filter hides is never restored or deleted.
  const selected = shown.filter(({ id }) => checked.has(id));
  const canDeleteAny = entries.some((entry) => entry.canDeleteForGood);

  function check(ids: string[], isChecked: boolean) {
    setFailure(null);
    setChecked((now) => {
      const next = new Set(now);
      for (const id of ids)
        if (isChecked) next.add(id);
        else next.delete(id);
      return next;
    });
  }

  function finish(message: ReactNode) {
    notifications.show({
      icon: <IconCheck size={18} aria-hidden />,
      color: "success",
      message,
    });
    setChecked(new Set());
    router.refresh();
  }

  async function handleRestore() {
    setRestoring(true);
    setFailure(null);
    const result = await onRestore(...selected.map(({ id }) => id));
    setRestoring(false);
    if (result.ok) finish(<RestoredNotice entries={selected} />);
    else setFailure(result);
  }

  const columns: ColumnDef[] = [
    {
      key: "id",
      label: "Select",
      sortable: false,
      width: 48,
      minWidth: 48,
      heading: (
        <Checkbox
          aria-label="Select all"
          checked={shown.length > 0 && selected.length === shown.length}
          indeterminate={selected.length > 0 && selected.length < shown.length}
          disabled={shown.length === 0 || restoring}
          onChange={(event) =>
            check(
              shown.map(({ id }) => id),
              event.currentTarget.checked,
            )
          }
        />
      ),
      render: ({ id, name }) => (
        <Checkbox
          aria-label={`Select ${name}`}
          checked={checked.has(String(id))}
          disabled={restoring}
          onChange={(event) => check([String(id)], event.currentTarget.checked)}
        />
      ),
    },
    {
      key: "name",
      label: "Deleted",
      minWidth: 220,
      render: ({ name, details }) => (
        <TwoLines first={String(name)} second={String(details)} />
      ),
    },
    {
      key: "kind",
      label: "Kind",
      render: ({ kind, type }) => (
        <TwoLines first={String(kind)} second={String(type)} />
      ),
    },
    { key: "reason", label: "Reason", minWidth: 200 },
    { key: "date", displayKey: "dateText", label: "Date", minWidth: 160 },
  ];

  return (
    <Stack gap="md">
      {/* What can be done with the selected entries. */}
      <Group justify="space-between" gap="sm">
        <Title order={1} size="h2">
          Trash
        </Title>
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRestore size={16} aria-hidden />}
            disabled={selected.length === 0}
            loading={restoring}
            onClick={() => void handleRestore()}
          >
            Restore
          </Button>
          {canDeleteAny && (
            <Button
              variant="default"
              leftSection={<IconTrashX size={16} aria-hidden />}
              disabled={
                restoring ||
                selected.length === 0 ||
                selected.some((entry) => !entry.canDeleteForGood)
              }
              onClick={dialog.open}
            >
              Delete for good
            </Button>
          )}
        </Group>
      </Group>
      <TypeListFilter
        placeholder="Code, type, or reason"
        defaultText={text}
        onTextChange={(value) => address.set("q", value)}
        result={
          selected.length > 0
            ? `${selected.length} of ${shown.length} selected`
            : formatCount(shown.length, "entry", "entries")
        }
      >
        <Select
          aria-label="Space"
          placeholder="Any space"
          data={getSpaceCodes(entries)}
          value={space}
          onChange={(value) => address.set("space", value ?? "")}
          clearable
          searchable
          w={180}
        />
        <Select
          aria-label="Kind"
          placeholder="Any kind"
          data={KIND_CHOICES}
          value={kind}
          onChange={(value) => address.set("kind", value ?? "")}
          clearable
          w={150}
        />
      </TypeListFilter>
      {/* Why nothing was restored. */}
      <SettingsFailure
        failure={failure && { text: failure.error, code: failure.errorCode }}
      />
      <SortableTable
        data={rows}
        columns={columns}
        rowKey="id"
        showSearch={false}
        pageSize={100}
        emptyMessage={
          entries.length === 0
            ? "The trash is empty"
            : "Nothing in the trash matches the filter"
        }
      />
      <DeleteForGoodDialog
        entries={selected}
        all={entries}
        opened={dialogOpened}
        onClose={dialog.close}
        onDelete={onDelete}
        onDone={(done) => {
          dialog.close();
          finish(
            `${done.length === 1 ? getEntryName(done[0]) : `${done.length} entries`} deleted for good`,
          );
        }}
      />
    </Stack>
  );
}
