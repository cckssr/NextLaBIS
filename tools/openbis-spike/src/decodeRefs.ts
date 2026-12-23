/**
 * Resolves the Jackson object identity of openBIS V3 JSON-RPC responses.
 *
 * Every object with "@type" carries a response-unique "@id". When the same object occurs again
 * (the same Person as registrator of many objects, a parent that is also listed elsewhere, shared
 * fetch options), the server writes only the number instead of the object. A number is therefore
 * ambiguous: it is a reference only where an object is expected. This decoder uses an allowlist of
 * such positions, derived from the captures in captures/read/:
 *
 * - fields that hold one DTO (registrator, modifier, space, project, experiment, type, …),
 * - elements of arrays that hold DTOs (parents, children, tags, history, …),
 * - every field of a fetch options object except count/from,
 * - map values of `sampleProperties` (object-valued properties) and of get… result maps,
 * - elements of `objects` in a search result.
 *
 * Numbers elsewhere stay numbers: dates (epoch ms), techId, ordinal, counts, and property values
 * (`properties` is never decoded, ARRAY_INTEGER values are numbers).
 *
 * The result can contain cycles (a parent's children contain the child), so do not JSON.stringify it.
 */

const SINGLE_REF_KEYS = new Set([
  "registrator",
  "modifier",
  "author",
  "owner",
  "leader",
  "user",
  "authorizationGroup",
  "space",
  "project",
  "experiment",
  "sample",
  "container",
  "type",
  "entityType",
  "sampleType",
  "propertyType",
  "vocabulary",
  "plugin",
  "validationPlugin",
  "dataStore",
  "physicalData",
  "linkedData",
  "storageFormat",
  "locatorType",
  "fetchOptions",
]);

const ARRAY_REF_KEYS = new Set([
  "parents",
  "children",
  "components",
  "containers",
  "projects",
  "experiments",
  "samples",
  "dataSets",
  "tags",
  "attachments",
  "history",
  "propertiesHistory",
  "spaceHistory",
  "projectHistory",
  "experimentHistory",
  "sampleHistory",
  "parentsHistory",
  "childrenHistory",
  "containerHistory",
  "componentsHistory",
  "containersHistory",
  "dataSetsHistory",
  "samplesHistory",
  "experimentsHistory",
  "contentCopiesHistory",
  "unknownHistory",
  "roleAssignments",
  "propertyAssignments",
  "terms",
  "semanticAnnotations",
  "objects",
]);

/** Map-valued fields whose values (or arrays of values) are DTOs. */
const MAP_REF_KEYS = new Set(["sampleProperties", "webAppSettings"]);

const FETCH_OPTIONS_SCALARS = new Set(["count", "from", "@id"]);

type Json = unknown;

function isDto(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as Record<string, unknown>)["@type"] === "string";
}

export interface DecodeResult<T> {
  value: T;
  /** Numbers that were replaced, by path. Useful to check the allowlist against new captures. */
  replaced: number;
  /** References that pointed to an unknown @id (should be 0). */
  dangling: string[];
}

export function decodeRefs<T = Json>(input: T): DecodeResult<T> {
  const byId = new Map<number, Record<string, unknown>>();
  const collect = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (isDto(o) && typeof o["@id"] === "number") byId.set(o["@id"], o);
      for (const x of Object.values(o)) collect(x);
    }
  };
  collect(input);

  let replaced = 0;
  const dangling: string[] = [];
  const visited = new Set<object>();

  const ref = (n: number, path: string): unknown => {
    const target = byId.get(n);
    if (!target) {
      dangling.push(`${path}=${n}`);
      return n;
    }
    replaced++;
    return target;
  };

  /** Decodes in place. `refHere` says whether a number at this position is a reference. */
  const walk = (v: unknown, path: string, refHere: boolean): unknown => {
    if (typeof v === "number") return refHere ? ref(v, path) : v;
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) v[i] = walk(v[i], `${path}[${i}]`, refHere);
      return v;
    }
    if (!v || typeof v !== "object" || visited.has(v)) return v;
    visited.add(v);
    const o = v as Record<string, unknown>;
    const isFetchOptions = isDto(o) && (o["@type"] as string).includes(".fetchoptions.");
    for (const key of Object.keys(o)) {
      if (key === "@id" || key === "@type" || key === "properties" || key === "metaData") continue;
      const child = o[key];
      const p = `${path}.${key}`;
      if (isFetchOptions && !FETCH_OPTIONS_SCALARS.has(key)) {
        o[key] = walk(child, p, true);
      } else if (SINGLE_REF_KEYS.has(key) || ARRAY_REF_KEYS.has(key)) {
        o[key] = walk(child, p, true);
      } else if (MAP_REF_KEYS.has(key) && child && typeof child === "object" && !Array.isArray(child)) {
        const m = child as Record<string, unknown>;
        for (const mk of Object.keys(m)) m[mk] = walk(m[mk], `${p}.${mk}`, true);
      } else {
        o[key] = walk(child, p, false);
      }
    }
    return o;
  };

  // Top level: a get… result is a plain map id → DTO; a search result is a DTO with `objects`.
  let value: unknown = input;
  if (input && typeof input === "object" && !Array.isArray(input) && !isDto(input)) {
    const m = input as Record<string, unknown>;
    for (const k of Object.keys(m)) m[k] = walk(m[k], k, true);
  } else {
    value = walk(input, "$", true);
  }
  return { value: value as T, replaced, dangling };
}
