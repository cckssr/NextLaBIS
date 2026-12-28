import type { ObjectSearchQuery, SearchObjects } from "./model";

/** Finds objects to link as parents or children. */
export const requestObjects: SearchObjects = async (query) => {
  const response = await fetch(
    `/api/objects?${new URLSearchParams({ ...query })}`,
  );
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};

/** What the route reads; `null` if it is no search. */
export function parseSearchParams(
  params: URLSearchParams,
): ObjectSearchQuery | null {
  const relation = params.get("relation");
  if (relation !== "parents" && relation !== "children") return null;
  return { text: params.get("text") ?? "", relation };
}
