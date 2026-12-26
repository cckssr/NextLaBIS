import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewObjectForm } from "@/components/entities/create/NewObjectForm.client";
import { ObjectTypePicker } from "@/components/entities/create/ObjectTypePicker.client";
import { createObject } from "@/lib/objects/createObject";
import { getNewObject } from "@/lib/objects/getNewObject";
import { getObjectTypeChoice } from "@/lib/objects/getObjectTypeChoice";

export const metadata: Metadata = { title: "New object" };

/** What `newObjectHref` writes. */
export interface NewObjectPageProps {
  searchParams: Promise<
    Partial<Record<"type" | "from" | "in" | "another", string | string[]>>
  >;
}

/** A parameter given twice counts once. */
const first = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

/** Page for a new object: first its type, then the form of that type. */
export default async function NewObjectPage({
  searchParams,
}: NewObjectPageProps) {
  const params = await searchParams;
  const typeCode = first(params.type);
  const sourceId = first(params.from);
  const placeId = first(params.in);

  if (!typeCode && !sourceId) {
    return <ObjectTypePicker {...await getObjectTypeChoice(placeId)} />;
  }

  const newObject = await getNewObject({ typeCode, sourceId, placeId });
  if (!newObject) notFound();
  return (
    <NewObjectForm
      key={JSON.stringify([typeCode, sourceId, placeId])}
      newObject={newObject}
      another={first(params.another) === "1"}
      onCreate={createObject}
    />
  );
}
