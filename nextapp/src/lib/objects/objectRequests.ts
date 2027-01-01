import type { ObjectSearchQuery, SearchObjects } from "./model";

/** Finds objects to link as parents or children, or for a property. */
export const requestObjects: SearchObjects = async (query) => {
  const response = await fetch(`/api/objects?${toSearchParams(query)}`);
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};

/** What `parseSearchParams` reads. */
export function toSearchParams({
  text,
  relation,
  objectTypeCode,
}: ObjectSearchQuery): URLSearchParams {
  const params = new URLSearchParams({ text });
  if (relation) params.set("relation", relation);
  if (objectTypeCode) params.set("type", objectTypeCode);
  return params;
}

/** What the route reads; `null` if it is no search. */
export function parseSearchParams(
  params: URLSearchParams,
): ObjectSearchQuery | null {
  const relation = params.get("relation") ?? undefined;
  if (relation && relation !== "parents" && relation !== "children")
    return null;
  return {
    text: params.get("text") ?? "",
    relation: relation as ObjectSearchQuery["relation"],
    objectTypeCode: params.get("type") ?? undefined,
  };
}
