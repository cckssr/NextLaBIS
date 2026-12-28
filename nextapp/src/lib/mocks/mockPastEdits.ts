/**
 * What users changed in some of the mock entities before now. The other mocks
 * state what an entity is like today; these state what it was like before.
 */
import type { PlaceRef } from "@/lib/entities/movePlace";
import type { PersonRef } from "@/lib/model/OpenBISModel";
import type { RawPropertyValues } from "@/lib/properties/model";
import { commonUsers } from "./commonUsers";
import { permId } from "./entityBuilders";

export interface MockPastEdit {
  time: Date;
  person: PersonRef;
  /** Until then, the changed properties had these values; `null` for none. */
  before?: RawPropertyValues;
  /** Until then, it was here. */
  placeBefore?: PlaceRef;
  /** Until then, the object had these parents, by permId. */
  parentsBefore?: string[];
}

const { johnDoe, janeDoe, bobSmith, aliceWilson } = commonUsers;

const QD = "QUANTUM_DOT_SAMPLE";
const BATCH = "SYNTHETIC_SAMPLE_BATCH";

const PROJECT: PlaceRef = {
  kind: "PROJECT",
  permId: permId("20240110090000001-6001"),
};

/** By permId, the oldest first. */
export const mockPastEdits: Record<string, MockPastEdit[]> = {
  // QD_B1_001
  "20240115093015001-5001": [
    // Three saves of the same work, minutes apart.
    {
      time: new Date("2024-01-16T09:12:00Z"),
      person: johnDoe,
      before: {
        [`${QD}.EMISSION_WAVELENGTH_NM`]: null,
        [`${QD}.ABSORPTION_PEAKS_NM`]: null,
      },
    },
    {
      time: new Date("2024-01-16T09:15:00Z"),
      person: johnDoe,
      before: { [`${QD}.PARTICLE_SIZE_NM`]: "4.0" },
    },
    {
      time: new Date("2024-01-16T09:19:00Z"),
      person: johnDoe,
      before: {
        [`${QD}.PARTICLE_SIZE_NM`]: "4.1",
        [`${QD}.PHOTOLUMINESCENCE_QY`]: "0.81",
      },
    },
    {
      time: new Date("2024-01-18T13:40:00Z"),
      person: janeDoe,
      placeBefore: PROJECT,
    },
    {
      time: new Date("2024-02-01T08:30:00Z"),
      person: janeDoe,
      parentsBefore: ["20240115093045002-5002"],
    },
    {
      time: new Date("2024-02-20T15:05:00Z"),
      person: janeDoe,
      before: {
        [`${QD}.IS_VALIDATED`]: "false",
        [`${QD}.QUALITY_SCORE`]: null,
      },
    },
    {
      time: new Date("2024-05-06T07:55:00Z"),
      person: aliceWilson,
      before: {
        [`${QD}.PREPARATION_NOTES`]:
          "Hot injection at 280 °C.\nShell grown with ZnS in 4 cycles.\nWashed with ethanol.",
      },
    },
    {
      time: new Date("2024-12-10T14:20:00Z"),
      person: bobSmith,
      before: {
        [`${QD}.STORAGE_SOLVENT`]: "CYCLOHEXANE",
        [`${QD}.STORAGE_TEMPERATURE`]: "4",
        [`${QD}.MEASUREMENT_SETTINGS`]:
          '{"integrationTimeMs":100,"excitationNm":405,"filters":["LP450"]}',
      },
    },
  ],
  // QD_BATCH_001
  "20240115093000123-4501": [
    {
      time: new Date("2024-03-28T16:10:00Z"),
      person: johnDoe,
      before: {
        [`${BATCH}.STATUS`]: "RUNNING",
        [`${BATCH}.END_DATE`]: null,
      },
    },
    {
      time: new Date("2024-12-10T14:20:00Z"),
      person: bobSmith,
      before: {
        [`${BATCH}.DESCRIPTION`]:
          "Influence of the shell growth time on quantum yield.",
      },
    },
  ],
  // QD_CHAR_2024
  "20240110090000001-6001": [
    {
      time: new Date("2024-01-12T10:00:00Z"),
      person: janeDoe,
      placeBefore: { kind: "SPACE", permId: permId("NANO_LAB") },
    },
  ],
  // Peak positions, batch 1
  "20240117143000002-6002": [
    {
      time: new Date("2024-01-19T11:25:00Z"),
      person: johnDoe,
      before: {
        "ANALYZED_DATA.SOFTWARE": "peakfit 2.2",
        NOTES: null,
      },
    },
  ],
};
