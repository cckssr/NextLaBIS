"use client";

import {
  Alert,
  Anchor,
  Box,
  Checkbox,
  Divider,
  List,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import { collectionCodePrefix } from "@/lib/collections/collectionCode";
import {
  applyRelationPatch,
  type SaveEntity,
} from "@/lib/entities/entityPatch";
import { ENTITY_SECTION_TITLES } from "@/lib/entities/entitySections";
import type { WithName } from "@/lib/entities/model";
import type { CreateEntity, NewEntity } from "@/lib/entities/newEntity";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import type { SearchObjects } from "@/lib/objects/model";
import {
  getPropertyLock,
  PROPERTY_LOCK_TEXT,
} from "@/lib/properties/form/propertyAccess";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import { requestCreation } from "@/lib/entities/entityRequests";
import { entityHref, newEntityHref, toPlaceId } from "@/lib/utils/entityHref";
import { EntityPropertyFields } from "@/components/properties/form/EntityPropertyFields.client";
import { EntityEditProvider } from "@/components/shared/EntityEdit/EntityEditProvider.client";
import { ObjectRelationFields } from "../relations/ObjectRelationFields.client";
import { NewEntityBackLink } from "./NewEntityBackLink.client";
import {
  NewEntityFields,
  type NewEntityIdentity,
} from "./NewEntityFields.client";
import { showCreated } from "./showCreated";

const NO_OBJECTS: WithName<OpenbisObject>[] = [];

export interface NewEntityFormProps {
  /** Read once: give the form a `key` that changes with type and source. */
  newEntity: NewEntity;
  /** Start with *Create another* checked; only for objects. */
  another?: boolean;
  /** Without it, the server creates the entity. */
  onCreate?: CreateEntity;
  /** Finds parents and children; without it, the server searches. */
  onSearchObjects?: SearchObjects;
}

/**
 * Second step of creating an object or a collection: where it is, its code,
 * and the properties of its type. The bar at the bottom creates it.
 *
 * - Afterwards its page opens. With *Create another* the form for the next
 *   object opens instead, with the values of the last one, for series of
 *   similar objects.
 * - A duplicate starts with the values of its source, and the cursor in the
 *   first field, because one value usually has to change. *Was* below a field
 *   is the value of the source.
 * - An object can be linked to parents and children at once. A duplicate
 *   starts with the parents of its source, but not with its children: they
 *   were made from the source.
 * - Fields that nobody can fill in here, such as computed ones, are left out.
 *   If openBIS demands a value for one, a notice says so before the user has
 *   filled in the rest.
 */
export function NewEntityForm({
  newEntity,
  another: initialAnother = false,
  onCreate,
  onSearchObjects,
}: NewEntityFormProps) {
  const {
    kind,
    type,
    places,
    place,
    source,
    parent,
    properties,
    assignments,
    parents = NO_OBJECTS,
  } = newEntity;
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [another, setAnother] = useState(initialAnother);
  const [initial] = useState<NewEntityIdentity>({
    placeId: place && toPlaceId(place),
    code: "",
  });
  const [identity, setIdentity] = useState(initial);
  const created = useRef<{ permId: string; code: string } | null>(null);

  const shownAssignments = useMemo(
    () =>
      assignments.filter((assignment) => {
        const lock = getPropertyLock(assignment);
        return (
          lock === null ||
          // The user should at least see why the entity cannot be created.
          (assignment.mandatory && lock !== "computed") ||
          !isEmptyRawValue(properties[assignment.propertyType.code])
        );
      }),
    [assignments, properties],
  );

  /** Mandatory values that are missing, and that nobody can enter here. */
  const missing = shownAssignments.flatMap((assignment) => {
    const { code, label } = assignment.propertyType;
    const lock = getPropertyLock(assignment);
    return assignment.mandatory &&
      lock !== null &&
      lock !== "computed" &&
      isEmptyRawValue(properties[code])
      ? [{ code, label, reason: PROPERTY_LOCK_TEXT[lock] }]
      : [];
  });

  const isDuplicate = source !== null;
  useEffect(() => {
    if (!isDuplicate) return;
    const input = rootRef.current?.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >("[data-property] :is(input:not([type=hidden]), textarea)");
    input?.focus({ preventScroll: true });
    input?.select();
  }, [isDuplicate]);

  const create: CreateEntity =
    onCreate ?? ((data) => requestCreation({ kind, data }));

  const handleSave: SaveEntity = async (patch) => {
    // `prepare` of the fields made sure that there is one.
    if (identity.placeId === null) return { ok: false };
    const result = await create({
      typeCode: type.code,
      placeId: identity.placeId,
      code: identity.code || undefined,
      properties: { ...properties, ...patch.properties },
      ...(kind === "OBJECT" && {
        parents: applyRelationPatch(
          parents.map(({ permId }) => permId),
          patch.parents,
        ),
        children: applyRelationPatch([], patch.children),
      }),
    });
    if (!result.ok) return result;
    created.current = { permId: result.permId, code: result.code };
    return { ok: true };
  };

  function handleSaved() {
    if (!created.current) return;
    const { permId, code } = created.current;
    // The next form names the object itself: a notification would cover the bar.
    if (!another) showCreated(code);
    // Not a link, but nothing is unsaved any more.
    router.push(
      another
        ? newEntityHref(kind, {
            sourceId: permId,
            placeId: identity.placeId ?? undefined,
            another,
          })
        : entityHref(kind, permId),
    );
    // Lists the browser has kept would miss it when the user goes back.
    router.refresh();
  }

  const chosenPlace = places.find(
    (candidate) => toPlaceId(candidate) === identity.placeId,
  );
  const generatedCodePrefix =
    kind === "COLLECTION"
      ? chosenPlace && collectionCodePrefix(chosenPlace.code)
      : type.generatedCodePrefix;
  const madeFrom = source ?? parent;
  const backTo = madeFrom ? { kind: "OBJECT" as const, ...madeFrom } : place;

  return (
    <EntityEditProvider
      initialMode="edit"
      onSave={handleSave}
      onSaved={handleSaved}
      saveLabel="Create"
      saveOptions={
        kind === "OBJECT" && (
          <Checkbox
            label="Create another"
            checked={another}
            onChange={(event) => setAnother(event.currentTarget.checked)}
          />
        )
      }
    >
      <Stack gap="lg" ref={rootRef}>
        {backTo && <NewEntityBackLink entity={backTo} />}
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
                {parent &&
                  `It becomes a child of ${parent.name ?? parent.code}. `}
                <Anchor
                  component={Link}
                  href={newEntityHref(kind, {
                    parentId: parent?.permId,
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
        {/* Why openBIS will refuse the entity, whatever the user enters. */}
        {missing.length > 0 && (
          <Alert
            color="warning"
            icon={<IconAlertTriangle aria-hidden />}
            title={`${type.code} cannot be created here`}
          >
            <Text size="sm">
              openBIS requires values that cannot be entered in NextLaBIS:
            </Text>
            <List size="sm" my={4}>
              {missing.map(({ code, label, reason }) => (
                <List.Item key={code} style={{ overflowWrap: "anywhere" }}>
                  {label}: {reason}
                </List.Item>
              ))}
            </List>
            {kind === "OBJECT" && (
              <Text size="sm">
                Duplicate an object that has these values instead.
              </Text>
            )}
          </Alert>
        )}
        {/* Place and code. */}
        <NewEntityFields
          kind={kind}
          places={places}
          generatedCodePrefix={generatedCodePrefix}
          initial={initial}
          value={identity}
          onChange={setIdentity}
        />
        {/* The properties of the type, if it has any. */}
        {shownAssignments.length > 0 && (
          <>
            <Divider />
            <Box component="section" aria-labelledby="new-entity-properties">
              <Title order={2} size="h3" mb="lg" id="new-entity-properties">
                Properties
              </Title>
              <EntityPropertyFields
                assignments={shownAssignments}
                properties={properties}
                objects={newEntity.referenceObjects}
                onSearchObjects={onSearchObjects}
                draftKey={newEntity.draftKey}
                isNew
              />
            </Box>
          </>
        )}
        {/* What the object comes from, and what was made from it. */}
        {kind === "OBJECT" &&
          (["parents", "children"] as const).map((relation) => (
            <Fragment key={relation}>
              <Divider />
              <Box
                component="section"
                aria-labelledby={`new-entity-${relation}`}
              >
                <Title
                  order={2}
                  size="h3"
                  mb="md"
                  id={`new-entity-${relation}`}
                >
                  {ENTITY_SECTION_TITLES[relation]}
                </Title>
                <ObjectRelationFields
                  relation={relation}
                  objects={relation === "parents" ? parents : NO_OBJECTS}
                  draftKey={newEntity.draftKey}
                  onSearch={onSearchObjects}
                />
              </Box>
            </Fragment>
          ))}
      </Stack>
    </EntityEditProvider>
  );
}
