import { afterAll, beforeAll, expect, it } from "vitest";

import {
  firstPageOf,
  LIST_SORT_FIELDS,
  type EntityListQuery,
  type ListPage,
} from "@/lib/entities/entityList";
import type { WithName } from "@/lib/entities/model";
import type { OpenbisDataset, OpenbisObject } from "@/lib/model/OpenBISModel";
import type { ExperimentDto, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import {
  fetchDatasetList,
  fetchObjectList,
} from "@/lib/openbis/fetchEntityList";
import { callOpenbis, dto, type OpenbisSession } from "@/lib/openbis/rpc";
import { connect } from "./connection";

let session: OpenbisSession;
beforeAll(async () => {
  session = await connect();
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

type Row = WithName<OpenbisObject | OpenbisDataset>;
type FetchList = (
  session: OpenbisSession,
  query: EntityListQuery,
) => Promise<ListPage<Row>>;

/** Up to 10 pages, one after the other. */
async function pagesOf(fetchList: FetchList, query: EntityListQuery) {
  const rows: Row[] = [];
  let total = Infinity;
  for (let page = 1; page <= 10 && rows.length < total; page++) {
    const next = await fetchList(session, { ...query, page });
    if (next.rows.length === 0) break;
    ({ total } = next);
    rows.push(...next.rows);
  }
  return { rows, total };
}

const LISTS = [
  ["OBJECT", "samples", fetchObjectList],
  ["DATASET", "dataSets", fetchDatasetList],
] as const;

it.for(LISTS)(
  "sorts and searches the longest list of a collection: %s",
  async ([kind, field, fetchList], { skip }) => {
    const found = await callOpenbis<SearchResultDto<ExperimentDto>>(
      session,
      "searchExperiments",
      [
        dto("experiment.search.ExperimentSearchCriteria"),
        dto("experiment.fetchoptions.ExperimentFetchOptions", {
          samples: dto("sample.fetchoptions.SampleFetchOptions"),
          dataSets: dto("dataset.fetchoptions.DataSetFetchOptions"),
        }),
      ],
    );
    const reader = createDtoReader(found);
    const [longest] = found.objects
      .map((ref) => reader.read(ref))
      .sort((a, b) => b[field]!.length - a[field]!.length);
    if (!longest?.[field]!.length) skip("No collection has any");
    const id = reader.read(longest.permId).permId;
    const query = firstPageOf({ kind, place: { kind: "COLLECTION", id } });

    const all = await pagesOf(fetchList, query);
    expect(all.total).toBe(longest[field]!.length);
    for (const name of LIST_SORT_FIELDS)
      for (const descending of [false, true]) {
        const sort = { field: name, descending };
        const { rows, total } = await pagesOf(fetchList, { ...query, sort });
        const message = JSON.stringify(sort);
        expect(total, message).toBe(all.total);
        // Nothing twice, so nothing is missing either.
        expect(new Set(rows.map((r) => r.permId)).size, message).toBe(
          rows.length,
        );
        if (name === "modified") {
          const dates = rows.map((r) => +r.modificationDate);
          expect(dates, message).toEqual(
            dates.toSorted((a, b) => (descending ? b - a : a - b)),
          );
        }
        if (name === "type") {
          const types = rows.map((r) => r.type.code);
          // Each type is one block.
          const blocks = types.filter((type, i) => type !== types[i - 1]);
          expect(blocks, message).toEqual([...new Set(types)]);
        }
      }

    // Part of a code in other letters, and the type.
    const [{ code, type }] = all.rows;
    const text = `${code.slice(1).toLowerCase()} ${type.code.toLowerCase()}`;
    const { rows } = await pagesOf(fetchList, { ...query, text });
    expect(rows.map((r) => r.code)).toContain(code);
    const none = await fetchList(session, { ...query, text: `${code} ?*` });
    expect(none).toEqual({ rows: [], total: 0 });
    console.log(`${kind}: ${all.total} in the longest list`);
  },
);
