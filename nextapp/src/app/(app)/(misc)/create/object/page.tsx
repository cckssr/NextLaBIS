import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewEntityForm } from "@/components/entities/create/NewEntityForm.client";
import { EntityTypePicker } from "@/components/entities/create/EntityTypePicker.client";
import { createObject } from "@/lib/objects/createObject";
import { getNewObject } from "@/lib/objects/getNewObject";
import { getObjectTypeChoice } from "@/lib/objects/getObjectTypeChoice";
import { searchObjects } from "@/lib/objects/searchObjects";
import { firstParam } from "@/lib/utils/firstParam";

export const metadata: Metadata = { title: "New object" };

/** What `newEntityHref` writes. */
export interface NewObjectPageProps {
  searchParams: Promise<
    Partial<Record<"type" | "from" | "in" | "another", string | string[]>>
  >;
}

/** Page for a new object: first its type, then the form of that type. */
export default async function NewObjectPage({
  searchParams,
}: NewObjectPageProps) {
  const params = await searchParams;
  const typeCode = firstParam(params.type);
  const sourceId = firstParam(params.from);
  const placeId = firstParam(params.in);

  if (!typeCode && !sourceId) {
    return <EntityTypePicker {...await getObjectTypeChoice(placeId)} />;
  }

  const newObject = await getNewObject({ typeCode, sourceId, placeId });
  if (!newObject) notFound();
  return (
    <NewEntityForm
      key={JSON.stringify([typeCode, sourceId, placeId])}
      newEntity={newObject}
      another={firstParam(params.another) === "1"}
      onCreate={createObject}
      onSearchObjects={searchObjects}
    />
  );
}
