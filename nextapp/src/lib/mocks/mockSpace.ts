import { SpaceOverview } from "@/lib/spaces/model";
import { mockProject, mockSpace, permId } from "./entityBuilders";
import { commonUsers } from "./commonUsers";

const spaceOne = mockSpace({
  code: "SPACE_ONE",
  description:
    "Quantum mechanics and optics research facility for advanced physics experiments.",
  registrator: commonUsers.johnDoe,
  registrationDate: new Date("2023-01-15T10:12:00Z"),
  modificationDate: new Date("2024-12-15T08:30:00Z"),
});

const nanoLab = mockSpace({
  code: "NANO_LAB",
  description:
    "Nanofabrication and surface analysis laboratory focusing on thin films and nanostructures.",
  registrator: commonUsers.aliceWilson,
  registrationDate: new Date("2022-10-05T09:20:00Z"),
  modificationDate: new Date("2024-12-10T16:45:00Z"),
});

const astroDet = mockSpace({
  code: "ASTRO_DET",
  description:
    "Astroparticle physics space for detector development and cosmic-ray measurements.",
  registrator: commonUsers.charlesLi,
  registrationDate: new Date("2021-04-12T08:00:00Z"),
  modificationDate: new Date("2024-12-18T18:10:00Z"),
});

const teachLabs = mockSpace({
  code: "TEACH_LABS",
  description:
    "Teaching laboratory space for undergraduate physics practical courses.",
  registrator: commonUsers.sophiaDavis,
  registrationDate: new Date("2020-01-08T09:00:00Z"),
  modificationDate: new Date("2024-11-30T12:00:00Z"),
});

export const spaceOverviewMock = [
  {
    space: spaceOne,

    projects: [
      mockProject(spaceOne, {
        code: "QD_CHAR_2024",
        permId: permId("20240110090000001-6001"),
        description:
          "Optical and electronic characterization of semiconductor quantum dots.",
        registrator: commonUsers.johnDoe,
        modifier: commonUsers.janeDoe,
        registrationDate: new Date("2024-01-10T09:00:00Z"),
        modificationDate: new Date("2024-12-15T08:30:00Z"),
        numberOfCollections: 12,
        numberOfObjects: 156,
      }),
      mockProject(spaceOne, {
        code: "LASER_SPEC",
        permId: permId("20231103144500002-6002"),
        description: "High-resolution laser spectroscopy measurements.",
        registrator: commonUsers.charlesLi,
        modifier: commonUsers.bobSmith,
        registrationDate: new Date("2023-11-03T14:45:00Z"),
        modificationDate: new Date("2024-12-14T11:20:00Z"),
        numberOfCollections: 8,
        numberOfObjects: 94,
      }),
      mockProject(spaceOne, {
        code: "PHOTONIC_2023",
        permId: permId("20230618112500003-6003"),
        description: "Band gap measurements in 2D photonic crystal structures.",
        registrator: commonUsers.aliceWilson,
        modifier: commonUsers.charlesLi,
        registrationDate: new Date("2023-06-18T11:25:00Z"),
        modificationDate: new Date("2024-12-12T15:40:00Z"),
        numberOfCollections: 10,
        numberOfObjects: 120,
      }),
      mockProject(spaceOne, {
        code: "TEMP_CAL_2024",
        permId: permId("20240202133000004-6004"),
        description:
          "Instrument temperature calibration and validation procedures.",
        registrator: commonUsers.davidBrown,
        modifier: commonUsers.mariaGarcia,
        registrationDate: new Date("2024-02-02T13:30:00Z"),
        modificationDate: new Date("2024-12-08T10:00:00Z"),
        numberOfCollections: 4,
        numberOfObjects: 28,
      }),
    ],
  } satisfies SpaceOverview,
  {
    space: nanoLab,

    projects: [
      mockProject(nanoLab, {
        code: "AFM_SURF_2024",
        permId: permId("20240122100000000-7101"),
        description: "AFM-based surface roughness and adhesion measurements.",
        registrator: commonUsers.aliceWilson,
        modifier: commonUsers.bobSmith,
        registrationDate: new Date("2024-01-22T10:00:00Z"),
        modificationDate: new Date("2024-12-09T09:15:00Z"),
        numberOfCollections: 6,
        numberOfObjects: 83,
      }),
      mockProject(nanoLab, {
        code: "THINFILM_ALD",
        permId: permId("20230314114000000-7102"),
        description: "Atomic layer deposition of oxide thin films.",
        registrator: commonUsers.bobSmith,
        modifier: commonUsers.aliceWilson,
        registrationDate: new Date("2023-03-14T11:40:00Z"),
        modificationDate: new Date("2024-11-28T14:05:00Z"),
        numberOfCollections: 9,
        numberOfObjects: 142,
      }),
    ],
  } satisfies SpaceOverview,
  {
    space: astroDet,

    projects: [
      mockProject(astroDet, {
        code: "COSMIC_MUONS",
        permId: permId("20220901123000000-7103"),
        description:
          "Long-term muon rate measurements with scintillator arrays.",
        registrator: commonUsers.charlesLi,
        modifier: commonUsers.davidBrown,
        registrationDate: new Date("2022-09-01T12:30:00Z"),
        modificationDate: new Date("2024-12-17T07:55:00Z"),
        numberOfCollections: 15,
        numberOfObjects: 312,
      }),
      mockProject(astroDet, {
        code: "DAQ_CAL",
        permId: permId("20230520151000000-7104"),
        description: "Calibration and validation of DAQ electronics.",
        registrator: commonUsers.davidBrown,
        modifier: commonUsers.charlesLi,
        registrationDate: new Date("2023-05-20T15:10:00Z"),
        modificationDate: new Date("2024-12-01T10:35:00Z"),
        numberOfCollections: 5,
        numberOfObjects: 67,
      }),
    ],
  } satisfies SpaceOverview,
  {
    space: teachLabs,

    projects: [
      mockProject(teachLabs, {
        code: "OPTICS_GP",
        permId: permId("20200201100000000-7105"),
        description: "Basic optics experiments for first-year students.",
        registrator: commonUsers.sophiaDavis,
        modifier: commonUsers.mariaGarcia,
        registrationDate: new Date("2020-02-01T10:00:00Z"),
        modificationDate: new Date("2024-09-15T14:20:00Z"),
        numberOfCollections: 18,
        numberOfObjects: 420,
      }),
      mockProject(teachLabs, {
        code: "ELEC_GP",
        permId: permId("20210312111500000-7106"),
        description: "Electronics lab experiments and measurement training.",
        registrator: commonUsers.mariaGarcia,
        modifier: commonUsers.sophiaDavis,
        registrationDate: new Date("2021-03-12T11:15:00Z"),
        modificationDate: new Date("2024-10-22T09:40:00Z"),
        numberOfCollections: 14,
        numberOfObjects: 305,
      }),
    ],
  } satisfies SpaceOverview,
];
