import { loginHref } from "@/lib/auth/returnPath";
import type {
  LoadNavigationChildren,
  LoadNavigationEntities,
  LoadNavigationPath,
  NavigationChildren,
  NavigationNode,
} from "./model";
import { toPageParams, toQueryParams } from "./navigationParams";

/** As JSON has no dates, they arrive as text. */
type NodeJson = Omit<NavigationNode, "registrationDate" | "modificationDate"> &
  Record<"registrationDate" | "modificationDate", string>;

const toNode = (json: NodeJson): NavigationNode => ({
  ...json,
  registrationDate: new Date(json.registrationDate),
  modificationDate: new Date(json.modificationDate),
});

/** Opens the login if the session has ended, as opening a page would. */
async function load<T>(route: string, params: URLSearchParams): Promise<T> {
  const response = await fetch(`/api/navigation/${route}?${params}`);
  if (response.status === 401) {
    const { pathname, search } = window.location;
    window.location.assign(loginHref(pathname + search));
  }
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
}

/** Loads one level of the side navigation. */
export const loadNavigationChildren: LoadNavigationChildren = async (query) => {
  const { nodes, total } = await load<
    Omit<NavigationChildren, "nodes"> & { nodes: NodeJson[] }
  >("children", toQueryParams(query));
  return { nodes: nodes.map(toNode), total };
};

/** Loads where the current page is in the side navigation. */
export const loadNavigationPath: LoadNavigationPath = async (kind, id) =>
  (await load<NodeJson[]>("path", toPageParams([{ kind, id }]))).map(toNode);

/** Loads the entities of the open tabs and of the pages opened last. */
export const loadNavigationEntities: LoadNavigationEntities = async (pages) =>
  pages.length === 0
    ? []
    : (await load<NodeJson[]>("entities", toPageParams(pages))).map(toNode);
