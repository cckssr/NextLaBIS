import { runInSession } from "@/lib/auth/getSession";
import {
  fetchDatasetList,
  fetchObjectList,
} from "@/lib/openbis/fetchEntityList";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { EntityTableRow, LoadEntityList } from "./entityList";
import { getDatasetListMock, getObjectListMock } from "./entityListMock";

/** Only what a table shows, because the answer has many rows. */
const toTableRow = ({
  kind,
  permId,
  code,
  name,
  type,
  object,
  collection,
  modificationDate,
}: EntityTableRow): EntityTableRow => ({
  kind,
  permId,
  code,
  name,
  type,
  object,
  collection,
  modificationDate,
});

/**
 * One page of the objects or datasets that a page lists.
 * Without an openBIS server it returns mock data.
 */
export const getEntityList: LoadEntityList = async (query) => {
  const isObject = query.kind === "OBJECT";
  const { rows, total } = getOpenbisServer()
    ? await runInSession<Awaited<ReturnType<LoadEntityList>>>((session) =>
        isObject
          ? fetchObjectList(session, query)
          : fetchDatasetList(session, query),
      )
    : isObject
      ? getObjectListMock(query)
      : getDatasetListMock(query);
  return { rows: rows.map(toTableRow), total };
};
