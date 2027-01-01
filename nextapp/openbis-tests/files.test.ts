import { afterAll, beforeAll, expect, it } from "vitest";

import type { OpenbisFile, OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { FileContent } from "@/lib/files/model";
import { fetchAfsFiles, openAfsFile } from "@/lib/openbis/afsFiles";
import { fetchDatasetFiles, openDatasetFile } from "@/lib/openbis/datasetFiles";
import type { DataSetDto, Ref, SearchResultDto } from "@/lib/openbis/dto";
import { createDtoReader } from "@/lib/openbis/dtoReader";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import {
  callOpenbis,
  dto,
  toServerUrl,
  type OpenbisSession,
} from "@/lib/openbis/rpc";
import { categoryOf, connect, server } from "./connection";

/** Owners of each kind; the newest ones, which are more likely to have files. */
const MAX_OWNERS = Number(process.env.OPENBIS_TEST_MAX_OBJECTS ?? 300);
/** Larger files are listed, but not downloaded. */
const MAX_BYTES = 5_000_000;
const PARALLEL = 5;

const NOT_REACHABLE =
  "nothing answers at its path: OPENBIS_URL has to lead to the web server in front of openBIS";

/** 404 comes from the application server, if there is no web server before it. */
const isReachable = async (path: string) =>
  (await fetch(toServerUrl(server, path))).status !== 404;

let session: OpenbisSession;
/** Why the files of objects and collections cannot be tested. */
let withoutAfs: string | false;
/** The same for datasets. */
let withoutDataStore: string | false;
beforeAll(async () => {
  const [connected, { afs }, afsAnswers, dataStoreAnswers] = await Promise.all([
    connect(),
    getServerCapabilities(server),
    isReachable("/afs-server/api"),
    isReachable("/datastore_server/rmi-data-store-server-v3.json"),
  ]);
  session = connected;
  withoutAfs = !afs
    ? "openBIS 20.10 has no AFS"
    : !afsAnswers && `AFS: ${NOT_REACHABLE}`;
  withoutDataStore = !dataStoreAnswers && `Data store: ${NOT_REACHABLE}`;
});
afterAll(async () => {
  if (session) await callOpenbis(session, "logout");
});

type WithPermId = Pick<DataSetDto, "kind"> & {
  permId: Ref<{ permId: string }>;
};

/** Lists the files of each owner, and downloads the first small one of each. */
async function checkFiles(
  [method, type]: [string, string],
  list: (permId: string) => Promise<OpenbisFile[]>,
  open: (permId: string, path: string) => Promise<FileContent>,
) {
  const found = await callOpenbis<SearchResultDto<WithPermId>>(
    session,
    method,
    [
      dto(`${type}.search.${ENTITY[type]}SearchCriteria`),
      dto(`${type}.fetchoptions.${ENTITY[type]}FetchOptions`, {
        from: 0,
        count: MAX_OWNERS,
        sort: dto(`${type}.fetchoptions.${ENTITY[type]}SortOptions`, {
          sortings: [
            dto("common.fetchoptions.Sorting", {
              field: "REGISTRATION_DATE",
              order: dto("common.fetchoptions.SortOrder", { asc: false }),
            }),
          ],
        }),
      }),
    ],
  );
  const reader = createDtoReader(found);
  const queue = found.objects
    .map((ref) => reader.read(ref))
    .filter(({ kind }) => type !== "dataset" || kind === "PHYSICAL")
    .map(({ permId }) => reader.read(permId).permId);
  const owners = queue.length;
  const count = { files: 0, downloads: 0 };
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        const files = await list(id);
        count.files += files.length;
        for (const file of files) {
          expect(file.path.startsWith("/"), id).toBe(true);
          expect(file.path.endsWith(`/${file.name}`), id).toBe(true);
          expect(file.directory).toBe(false);
          expect(file.ownerPermId).toBe(id as OpenbisPermId);
        }
        const file = files.find(({ size }) => size! <= MAX_BYTES);
        if (!file) continue;
        const content = await open(id, file.path);
        const bytes = await new Response(content).arrayBuffer();
        expect(bytes.byteLength, `${id} ${file.path}`).toBe(file.size);
        count.downloads++;
      }
    }),
  );
  console.log(
    `${type}: ${owners} owners, ${count.files} files, ${count.downloads} downloaded`,
  );
}

const ENTITY: Record<string, string> = {
  sample: "Sample",
  experiment: "Experiment",
  dataset: "DataSet",
};

it("files on objects and collections", async ({ skip }) => {
  if (withoutAfs) skip(withoutAfs);
  const list = async (id: string) =>
    (await fetchAfsFiles(session, id)).filter(({ directory }) => !directory);
  const open = (id: string, path: string) => openAfsFile(session, id, path);
  await checkFiles(["searchSamples", "sample"], list, open);
  await checkFiles(["searchExperiments", "experiment"], list, open);
  expect(await categoryOf(open("NO-SUCH-ENTITY", "/a"))).toBe("permission");
});

it("files of datasets", async ({ skip }) => {
  if (withoutDataStore) skip(withoutDataStore);
  await checkFiles(
    ["searchDataSets", "dataset"],
    (id) => fetchDatasetFiles(session, id),
    (id, path) => openDatasetFile(session, id, path),
  );
  expect(
    await categoryOf(openDatasetFile(session, "NO-SUCH-DATASET", "/a")),
  ).toBe("notFound");
});

it("tells when the session has ended", async ({ skip }) => {
  if (withoutDataStore) skip(withoutDataStore);
  const ended = await connect();
  await callOpenbis(ended, "logout");
  if (!withoutAfs)
    expect(await categoryOf(fetchAfsFiles(ended, "1"))).toBe("session");
  expect(await categoryOf(fetchDatasetFiles(ended, "1"))).toBe("session");
  expect(await categoryOf(openDatasetFile(ended, "1", "/a"))).toBe("session");
});
