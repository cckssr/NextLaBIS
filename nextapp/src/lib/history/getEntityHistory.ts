import { cache } from "react";

import { runAsUser } from "@/lib/auth/getSession";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getNavigationEntities } from "@/lib/navigation/getNavigationEntities";
import { fetchHistory } from "@/lib/openbis/fetchHistory";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { buildHistory, getLinkedEntities } from "./buildHistory";
import { getHistoryMock } from "./mockProvider";
import {
  linkedKey,
  type EntityHistory,
  type HistoryKind,
  type HistoryView,
  type LinkedEntity,
  type StoredHistory,
} from "./model";

/**
 * The history as it is stored. Cached per request: the page and its title load
 * it once.
 */
export const getStoredHistory = cache(
  async (kind: HistoryKind, permId: string): Promise<StoredHistory | null> =>
    getOpenbisServer()
      ? runAsUser((session) => fetchHistory(session, kind, permId))
      : getHistoryMock(kind, permId),
);

/** Names, or codes, of the entities the user can see. */
export async function getNames(
  entities: readonly LinkedEntity[],
): Promise<EntityHistory["names"]> {
  const byKey = new Map(entities.map((e) => [linkedKey(e), e]));
  if (byKey.size === 0) return {};
  const pages = [...byKey.values()].map(({ kind, permId }) => ({
    kind,
    id: permId,
  }));
  const nodes = getOpenbisServer()
    ? await runAsUser(() => getNavigationEntities(pages))
    : await getNavigationEntities(pages);
  return Object.fromEntries(
    nodes.map((node) => [linkedKey(node), node.name ?? node.code]),
  );
}

/**
 * Longer names for the two places of a move that have the same name. That is
 * common: the ELN calls the first collection of each project the same.
 */
async function getPlaceNames(
  { items }: Pick<EntityHistory, "items">,
  names: EntityHistory["names"],
): Promise<EntityHistory["names"]> {
  const places = items
    .flatMap(({ changes }) => changes)
    .flatMap((change) => {
      if (change.type !== "move" || !change.from || !change.to) return [];
      const [from, to] = [
        names[linkedKey(change.from)],
        names[linkedKey(change.to)],
      ];
      return from !== undefined && from === to ? [change.from, change.to] : [];
    });
  const byKey = new Map(places.map((place) => [linkedKey(place), place]));
  const paths = await Promise.all(
    [...byKey].map(async ([key, { kind, permId }]) => {
      const crumbs = await getBreadcrumbs(kind, permId);
      return [key, crumbs.map(({ label }) => label).join(" / ")] as const;
    }),
  );
  return Object.fromEntries(paths.filter(([, path]) => path !== ""));
}

/**
 * Fetch what changed in an entity, by whom, and when. Without an openBIS
 * server it returns mock data.
 *
 * @returns `null` if there is no such entity or the user may not see it
 */
export async function getEntityHistory(
  kind: HistoryKind,
  permId: string,
  view: HistoryView,
): Promise<EntityHistory | null> {
  const stored = await getStoredHistory(kind, permId);
  if (!stored) return null;
  const history = buildHistory(stored, view);
  const names = await getNames(getLinkedEntities(history));
  return {
    ...history,
    names: { ...names, ...(await getPlaceNames(history, names)) },
  };
}

/** Title of the browser tab, with the name of the entity. */
export async function getHistoryTitle(
  kind: HistoryKind,
  permId: string,
): Promise<string> {
  const stored = await getStoredHistory(kind, permId);
  return stored ? `History of ${stored.name ?? stored.code}` : "Not found";
}
