import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { HistoryRelation, ShownLinks } from "@/lib/history/model";

/** A place has no label of its own: an entity is always in one. */
type LinkRelation = Exclude<HistoryRelation, "place">;

const RELATION_LABELS: Record<
  Exclude<LinkRelation, "content">,
  [one: string, more: string]
> = {
  parent: ["Parent", "Parents"],
  child: ["Child", "Children"],
  container: ["Container", "Containers"],
  component: ["Component", "Components"],
  dataset: ["Dataset", "Datasets"],
};

/** Such as `Parent` or `Objects`. */
export function toRelationLabel(
  relation: LinkRelation,
  { entities, count }: ShownLinks,
): string {
  if (relation !== "content")
    return RELATION_LABELS[relation][count === 1 ? 0 : 1];
  const kinds = new Set(entities.map(({ kind }) => kind));
  if (kinds.size > 1) return "Contents";
  return ENTITY_KIND_LABELS[entities[0].kind] + (count === 1 ? "" : "s");
}
