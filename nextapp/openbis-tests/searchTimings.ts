import type { SampleDto, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { ROW } from "@/lib/openbis/fetchOptions";
import { fetchAdvancedSearch } from "@/lib/openbis/fetchAdvancedSearch";
import { fetchSearchPage } from "@/lib/openbis/fetchSearchPage";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { fetchFilterChoices } from "@/lib/openbis/fetchFilterChoices";
import { fetchSearchOptions } from "@/lib/openbis/fetchSearchOptions";
import { searchAllKinds } from "@/lib/openbis/searchAllKinds";
import { toObjectRow } from "@/lib/openbis/toModel";
import { getFilterFields, resolveSearch } from "@/lib/search/searchFilters";
import {
  EMPTY_SEARCH,
  SEARCH_PAGE_SIZE,
  type SearchFilter,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { connect, server, userId } from "./connection";

/** Longer than this, a user wonders whether anything happens. */
const SLOW_MS = 1000;

interface TimedCase {
  name: string;
  /** Returns the number of results. */
  run: () => Promise<number | string>;
}

const USAGE = `npm run time-openbis-search -- [--runs=5] [word …]
Without words, it takes some from the objects of the server.`;

function parseArgs(args: string[]) {
  const words = args.filter((arg) => !arg.startsWith("--"));
  const options = args.filter((arg) => arg.startsWith("--"));
  const runs = Number(options[0]?.match(/^--runs=(\d+)$/)?.[1] ?? 5);
  if (options.length > 1 || (options[0] && !/^--runs=\d+$/.test(options[0])))
    throw new Error(USAGE);
  if (runs < 1) throw new Error(USAGE);
  return { runs, words };
}

/** The most frequent words of names, as they have the most results. */
async function getSamples(session: OpenbisSession) {
  const found = await callOpenbis<SearchResultDto<SampleDto>>(
    session,
    "searchSamples",
    [
      dto("sample.search.SampleSearchCriteria"),
      { ...ROW.OBJECT, from: 0, count: 500 },
    ],
  );
  const reader = createDtoReader(found);
  const rows = found.objects.map((ref) => toObjectRow(reader, ref));
  const words = rows
    .flatMap(({ name }) => name?.split(/[^\p{L}]+/u) ?? [])
    .filter((word) => word.length > 4);
  const count = new Map<string, number>();
  for (const word of words) count.set(word, (count.get(word) ?? 0) + 1);
  return {
    total: found.totalCount,
    code: rows.at(-1)?.code ?? "NONE",
    type: rows.at(-1)?.type.code ?? "UNKNOWN",
    words: [...count]
      .toSorted(([, a], [, b]) => b - a)
      .map(([word]) => word)
      .slice(0, 6),
  };
}

function getCases(
  session: OpenbisSession,
  { code, type }: { code: string; type: string },
  words: string[],
): TimedCase[] {
  const [first = "sample"] = words;
  const two = words.slice(0, 2).join(" ");
  const six = Array.from({ length: 6 }, (_, i) => words[i] ?? `word${i}`);
  const texts = [
    ["one word", first],
    ["two words", two],
    ["six words", six.join(" ")],
    ["two letters", first.slice(0, 2)],
    ["a code", code],
    ["nothing", "zqxnothing"],
  ];
  const page = (name: string, patch: Partial<SearchQuery>): TimedCase => ({
    name: `page: ${name}`,
    run: async () => {
      const { kind, counts } = await fetchSearchPage(session, {
        ...EMPTY_SEARCH,
        ...patch,
      });
      return counts[kind];
    },
  });
  const filters = [
    { id: "type", value: type },
    { id: "created", value: "2000-01-01.." },
    { id: "by", value: userId },
  ];
  const ofType = { kind: "OBJECT", filters } as const;
  /** As the page does, with loading what the filters offer. */
  const filtered =
    (text: string, others: SearchFilter[] = []) =>
    async () => {
      const options = await fetchSearchOptions(session, ofType);
      const { query, active } = resolveSearch(
        {
          ...EMPTY_SEARCH,
          kind: "OBJECT",
          text,
          filters: [...filters, ...others],
        },
        options,
      );
      return (await fetchSearchPage(session, query, active)).counts.OBJECT;
    };
  const often = first.slice(0, 2);
  const or = (conditions: string[]) => conditions.join(" or ");
  return [
    {
      name: "connection only",
      run: async () => {
        await callOpenbis(session, "getSessionInformation");
        return "";
      },
    },
    ...texts.map(([name, text]) => ({
      name: `quick: ${name}`,
      run: async () => {
        const { hits, hasMore } = await searchAllKinds(session, text);
        return `${hits.length}${hasMore ? "+" : ""}`;
      },
    })),
    ...texts.map(([name, text]) => page(name, { text })),
    ...(["code", "type"] as const).map((field) =>
      page(`two letters, by ${field}`, {
        text: often,
        kind: "OBJECT",
        sort: { field, descending: false },
      }),
    ),
    page("two letters, page 100", { text: often, kind: "OBJECT", page: 100 }),
    {
      name: "choices of the filters",
      run: async () => {
        const options = await fetchSearchOptions(session, ofType);
        return getFilterFields("OBJECT", options).length;
      },
    },
    ...[
      ["part of a code", "code contains 1"],
      ["any field", `any contains ${often}`],
      ["not any field", `any not contains ${often}`],
      ["one of five", or(words.slice(0, 5).map((w) => `any word ${w}`))],
      [
        "none of five",
        `not (${or(words.slice(0, 5).map((w) => `any word ${w}`))})`,
      ],
      ["parents of parents", "parent (parent (code contains 1))"],
      ["in no collection", "collection is empty"],
    ].map(([name, where]) => ({
      name: `advanced: ${name}`,
      run: async () => {
        const { result } = await fetchAdvancedSearch(session, {
          ...EMPTY_SEARCH,
          where,
          kind: "OBJECT",
        });
        return result?.counts.OBJECT ?? "failed";
      },
    })),
    {
      name: "choices of the collection, on demand",
      run: async () => (await fetchFilterChoices(session, "collection")).length,
    },
    { name: "whole page: three filters", run: filtered("") },
    { name: "whole page: filters and word", run: filtered(first) },
    {
      name: "whole page: excluded tag, and parents",
      run: filtered("", [
        { id: "tag", value: "!NLB_NONE" },
        { id: "parent.text", value: often },
      ]),
    },
  ];
}

/** Milliseconds of each run, one after the other. */
async function time({ run }: TimedCase, runs: number) {
  // The first run fills caches of the server and is not counted.
  const results = await run();
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    await run();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return { results, times };
}

/** Measures the search on a server. It changes nothing. See openbis.md. */
export async function main(args: string[]): Promise<void> {
  const { runs, words } = parseArgs(args);
  const session = await connect();
  try {
    const samples = await getSamples(session);
    const used = words.length > 0 ? words : samples.words;
    console.log(
      `${server.baseUrl} as ${userId}: ${samples.total} objects, ${runs} runs each, ${SEARCH_PAGE_SIZE} rows per page\nWords: ${used.join(" ")}`,
    );
    const rows = [];
    for (const timed of getCases(session, samples, used)) {
      const { results, times } = await time(timed, runs);
      const median = times[Math.floor(times.length / 2)];
      rows.push({
        "": timed.name,
        results,
        "fastest (ms)": Math.round(times[0]),
        "median (ms)": Math.round(median),
        "slowest (ms)": Math.round(times[times.length - 1]),
        slow: median > SLOW_MS ? "slow" : "",
      });
    }
    console.table(rows);
  } finally {
    await callOpenbis(session, "logout");
  }
}
