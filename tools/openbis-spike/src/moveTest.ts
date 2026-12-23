/**
 * AP3: move SPIKE_OBJ_B from /SPIKE_B/SPIKE_PROJ_B/SPIKE_COLL_B to /SPIKE_A/SPIKE_PROJ_A/SPIKE_COLL_A
 * and back, reading it by permId before, between and after. Captures: captures/move/.
 */
import { RpcClient, loadEnv } from "./rpc.js";

const c = new RpcClient(loadEnv());
const t = (type: string, fields: Record<string, unknown> = {}) => ({ "@type": `as.dto.${type}`, ...fields });
const FO = t("sample.fetchoptions.SampleFetchOptions", {
  space: t("space.fetchoptions.SpaceFetchOptions"),
  project: t("project.fetchoptions.ProjectFetchOptions"),
  experiment: t("experiment.fetchoptions.ExperimentFetchOptions"),
  history: t("history.fetchoptions.HistoryEntryFetchOptions"),
});

type Sample = { permId: { permId: string }; identifier: { identifier: string } };
const cap = (name: string) => ({ pkg: "move", name });

await c.login();
try {
  const start = await c.call<Record<string, Sample>>("getSamples", [[t("sample.id.SampleIdentifier", { identifier: "/SPIKE_B/SPIKE_PROJ_B/SPIKE_OBJ_B" })], FO], cap("1-before"));
  const sample = Object.values(start)[0];
  if (!sample) throw new Error("SPIKE_OBJ_B is not in /SPIKE_B/SPIKE_PROJ_B; run the seed or move it back first");
  const permId = t("sample.id.SamplePermId", { permId: sample.permId.permId });

  const moveTo = (collection: string, name: string) =>
    c.call("updateSamples", [[t("sample.update.SampleUpdate", { sampleId: permId, experimentId: t("common.update.FieldUpdateValue", { isModified: true, value: t("experiment.id.ExperimentIdentifier", { identifier: collection }) }) })]], cap(name));

  await moveTo("/SPIKE_A/SPIKE_PROJ_A/SPIKE_COLL_A", "2-move-to-A");
  const moved = await c.call<Record<string, Sample>>("getSamples", [[permId], FO], cap("3-after-move-by-permId"));
  await c.call("getSamples", [[t("sample.id.SampleIdentifier", { identifier: "/SPIKE_B/SPIKE_PROJ_B/SPIKE_OBJ_B" })], FO], cap("4-old-identifier"));
  await moveTo("/SPIKE_B/SPIKE_PROJ_B/SPIKE_COLL_B", "5-move-back");
  const back = await c.call<Record<string, Sample>>("getSamples", [[permId], FO], cap("6-after-move-back"));

  console.log(
    `permId ${sample.permId.permId}: ${sample.identifier.identifier} -> ${Object.values(moved)[0]?.identifier.identifier} -> ${Object.values(back)[0]?.identifier.identifier}`,
  );
} finally {
  await c.logout();
}
