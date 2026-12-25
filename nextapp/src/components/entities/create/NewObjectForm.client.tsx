"use client";

import {
  Anchor,
  Box,
  Checkbox,
  Divider,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import type { SaveEntity } from "@/lib/entities/entityPatch";
import type { CreateObject, NewObject } from "@/lib/objects/model";
import { getPropertyLock } from "@/lib/properties/form/propertyAccess";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { entityHref, newObjectHref } from "@/lib/utils/entityHref";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { NewObjectBackLink } from "./NewObjectBackLink.client";
import {
  NewObjectFields,
  type NewObjectIdentity,
} from "./NewObjectFields.client";

export interface NewObjectFormProps {
  /** Read once: give the form a `key` that changes with type and source. */
  newObject: NewObject;
  /** Start with *Create another* checked. */
  another?: boolean;
  onCreate: CreateObject;
}

/**
 * Second step of creating an object: where it is, its code, and the
 * properties of its type. The bar at the bottom creates it.
 *
 * - Afterwards the page of the object opens. With *Create another* the form
 *   for the next one opens instead, with the values of the last one, for
 *   series of similar objects.
 * - A duplicate starts with the values of its source, and the cursor in the
 *   first field, because one value usually has to change. *Was* below a field
 *   is the value of the source.
 * - Fields that nobody can fill in here, such as computed ones, are left out.
 */
export function NewObjectForm({
  newObject,
  another: initialAnother = false,
  onCreate,
}: NewObjectFormProps) {
  const { type, places, place, source, properties, assignments } = newObject;
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [another, setAnother] = useState(initialAnother);
  const [initial] = useState<NewObjectIdentity>({
    placeId: place?.permId ?? null,
    code: "",
  });
  const [identity, setIdentity] = useState(initial);
  const created = useRef<{ permId: string; code: string } | null>(null);

  const shownAssignments = useMemo(
    () =>
      assignments.filter(
        (assignment) =>
          getPropertyLock(assignment) === null ||
          // Without an editor for it, the user should at least see why the
          // object cannot be created.
          (assignment.mandatory &&
            getPropertyLock(assignment) === "unsupported") ||
          !isEmptyRawValue(properties[assignment.propertyType.code]),
      ),
    [assignments, properties],
  );

  const isDuplicate = source !== null;
  useEffect(() => {
    if (!isDuplicate) return;
    const input = rootRef.current?.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >("[data-property] :is(input:not([type=hidden]), textarea)");
    input?.focus({ preventScroll: true });
    input?.select();
  }, [isDuplicate]);

  const handleSave: SaveEntity = async (patch) => {
    // `prepare` of the fields made sure that there is one.
    if (identity.placeId === null) return { ok: false };
    const result = await onCreate({
      typeCode: type.code,
      placeId: identity.placeId,
      code: identity.code || undefined,
      properties: { ...properties, ...patch.properties },
    });
    if (!result.ok) return result;
    created.current = { permId: result.permId, code: result.code };
    return { ok: true };
  };

  function handleSaved() {
    if (!created.current) return;
    const { permId, code } = created.current;
    // The next form names the object itself: a notification would cover the bar.
    if (!another) {
      notifications.show({
        icon: <IconCheck size={18} aria-hidden />,
        color: "success",
        message: `${code} created`,
      });
    }
    // Not a link, but nothing is unsaved any more.
    router.push(
      another
        ? newObjectHref({
            sourceId: permId,
            placeId: identity.placeId ?? undefined,
            another,
          })
        : entityHref("OBJECT", permId),
    );
  }

  const backTo = source ? { kind: "OBJECT" as const, ...source } : place;

  return (
    <EntityEditProvider
      initialMode="edit"
      onSave={handleSave}
      onSaved={handleSaved}
      saveLabel="Create"
      saveOptions={
        <Checkbox
          label="Create another"
          checked={another}
          onChange={(event) => setAnother(event.currentTarget.checked)}
        />
      }
    >
      <Stack gap="lg" ref={rootRef}>
        {backTo && <NewObjectBackLink entity={backTo} />}
        {/* What is created: type, and the source of a duplicate. */}
        <Stack component="header" gap={4}>
          <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
            New {type.code}
          </Title>
          <Text
            size="sm"
            c="dimmed"
            style={{ overflowWrap: "anywhere" }}
            // Says that the last one was created.
            role={source ? "status" : undefined}
          >
            {source ? (
              <>
                {initialAnother && (
                  <>
                    <Anchor
                      component={Link}
                      href={entityHref("OBJECT", source.permId)}
                      size="sm"
                    >
                      {source.code}
                    </Anchor>{" "}
                    created.{" "}
                  </>
                )}
                The form starts with the values of {source.name ?? source.code}.
                {assignments.some(({ unique }) => unique) &&
                  " Values that have to be unique are empty."}
              </>
            ) : (
              <>
                {type.description && `${type.description} `}
                <Anchor
                  component={Link}
                  href={newObjectHref({
                    placeId: identity.placeId ?? undefined,
                  })}
                  size="sm"
                >
                  Change type
                </Anchor>
              </>
            )}
          </Text>
        </Stack>
        {/* Project or collection, and code. */}
        <NewObjectFields
          places={places}
          generatedCodePrefix={type.generatedCodePrefix}
          initial={initial}
          value={identity}
          onChange={setIdentity}
        />
        <Divider />
        {/* The properties of the type. */}
        <Box component="section" aria-labelledby="new-object-properties">
          <Title order={2} size="h3" mb="lg" id="new-object-properties">
            Properties
          </Title>
          <EntityPropertyFields
            assignments={shownAssignments}
            properties={properties}
            objects={newObject.referenceObjects}
            draftKey={newObject.draftKey}
            isNew
          />
        </Box>
      </Stack>
    </EntityEditProvider>
  );
}
