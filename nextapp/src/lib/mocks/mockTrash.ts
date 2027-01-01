/** A trash for Storybook and tests. Its entities are in no other mock. */
import type { TrashEntry } from "@/lib/trash/trash";
import { permId } from "./entityBuilders";

/** The latest first, as openBIS entries are shown. */
export const mockTrash: TrashEntry[] = [
  {
    id: "42",
    reason: "Measured again with the new detector",
    date: new Date("2026-02-28T15:20:00Z"),
    deleted: [
      {
        kind: "COLLECTION",
        permId: permId("20260110080000000-700"),
        identifier: "/NANOLAB/QUANTUM_DOTS/XRD_OLD",
        typeCode: "DEFAULT_EXPERIMENT",
      },
    ],
    contents: { COLLECTION: 0, OBJECT: 12, DATASET: 1 },
    canDeleteForGood: true,
  },
  {
    id: "41",
    reason: "Wrong sample numbers",
    date: new Date("2026-02-27T09:05:00Z"),
    deleted: [21, 22, 23].map((number) => ({
      kind: "OBJECT" as const,
      permId: permId(`20260110080000000-${number}`),
      identifier: `/NANOLAB/QUANTUM_DOTS/QD_${number}`,
      typeCode: "SAMPLE",
    })),
    contents: { COLLECTION: 0, OBJECT: 0, DATASET: 0 },
    canDeleteForGood: true,
  },
  {
    id: "30",
    reason: "Uploaded twice",
    date: new Date("2026-02-14T09:31:00Z"),
    deleted: [
      {
        kind: "DATASET",
        permId: permId("20260214093012345-812"),
        identifier: "20260214093012345-812",
        typeCode: "RAW_DATA",
      },
    ],
    contents: { COLLECTION: 0, OBJECT: 0, DATASET: 0 },
    canDeleteForGood: true,
  },
  {
    id: "17",
    reason: "",
    date: new Date("2026-01-20T12:00:00Z"),
    deleted: [
      {
        kind: "OBJECT",
        permId: permId("20251201100000000-77"),
        identifier: "/BIOLAB/PCR/PRIMER_7",
        typeCode: "PRIMER",
      },
    ],
    contents: { COLLECTION: 0, OBJECT: 0, DATASET: 1 },
    canDeleteForGood: false,
  },
];
