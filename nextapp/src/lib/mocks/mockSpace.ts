import type { OpenbisProject, OpenbisSpace } from "@/lib/model/OpenBISModel";
import { mockProject, mockSpace, permId } from "./entityBuilders";
import { commonUsers } from "./commonUsers";

const spaceOne = mockSpace({
  code: "SPACE_ONE",
  // As the ELN stores it.
  description:
    "<p>Quantum mechanics and optics research facility for <strong>advanced physics experiments</strong>.</p>",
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

/** A space and its projects. */
export interface MockSpaceContent {
  space: OpenbisSpace;
  projects: OpenbisProject[];
}

export const mockSpaceContents: MockSpaceContent[] = [
  {
    space: spaceOne,

    projects: [
      mockProject(spaceOne, {
        code: "QD_CHAR_2024",
        permId: permId("20240110090000001-6001"),
        description:
          "<p>Optical and electronic characterization of semiconductor quantum dots.</p><ul><li>Sizes from 2 to 8 nm</li><li>Emission from 480 to 650 nm</li></ul>",
        registrator: commonUsers.johnDoe,
        modifier: commonUsers.janeDoe,
        registrationDate: new Date("2024-01-10T09:00:00Z"),
        modificationDate: new Date("2024-12-15T08:30:00Z"),
      }),
      mockProject(spaceOne, {
        code: "LASER_SPEC",
        permId: permId("20231103144500002-6002"),
        description: "High-resolution laser spectroscopy measurements.",
        registrator: commonUsers.charlesLi,
        modifier: commonUsers.bobSmith,
        registrationDate: new Date("2023-11-03T14:45:00Z"),
        modificationDate: new Date("2024-12-14T11:20:00Z"),
      }),
      mockProject(spaceOne, {
        code: "PHOTONIC_2023",
        permId: permId("20230618112500003-6003"),
        description: "Band gap measurements in 2D photonic crystal structures.",
        registrator: commonUsers.aliceWilson,
        modifier: commonUsers.charlesLi,
        registrationDate: new Date("2023-06-18T11:25:00Z"),
        modificationDate: new Date("2024-12-12T15:40:00Z"),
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
      }),
      mockProject(spaceOne, {
        code: "NONLINEAR_OPT",
        permId: permId("20240320145000005-6005"),
        description:
          "Nonlinear optical effects and frequency conversion studies.",
        registrator: commonUsers.sophiaDavis,
        modifier: commonUsers.johnDoe,
        registrationDate: new Date("2024-03-20T14:50:00Z"),
        modificationDate: new Date("2024-12-10T09:15:00Z"),
      }),
      mockProject(spaceOne, {
        code: "PLASMONICS",
        permId: permId("20240515162300006-6006"),
        description:
          "Surface plasmon resonance and plasmonic nanostructure characterization.",
        registrator: commonUsers.mariaGarcia,
        modifier: commonUsers.aliceWilson,
        registrationDate: new Date("2024-05-15T16:23:00Z"),
        modificationDate: new Date("2024-12-13T14:30:00Z"),
      }),
      mockProject(spaceOne, {
        code: "QUANTUM_DOTS_THEORY",
        permId: permId("20240710113000007-6007"),
        description:
          "Theoretical calculations and simulations of quantum dot properties.",
        registrator: commonUsers.charlesLi,
        modifier: commonUsers.sophiaDavis,
        registrationDate: new Date("2024-07-10T11:30:00Z"),
        modificationDate: new Date("2024-12-11T16:45:00Z"),
      }),
      mockProject(spaceOne, {
        code: "PEROVSKITE_HALIDE",
        permId: permId("20240825093000008-6008"),
        description:
          "Halide perovskite materials for solar cells and light-emitting devices.",
        registrator: commonUsers.bobSmith,
        modifier: commonUsers.charlesLi,
        registrationDate: new Date("2024-08-25T09:30:00Z"),
        modificationDate: new Date("2024-12-09T11:20:00Z"),
      }),
      mockProject(spaceOne, {
        code: "PHOTOVOLTAIC_CHAR",
        permId: permId("20240912140000009-6009"),
        description:
          "Photovoltaic device characterization and performance analysis.",
        registrator: commonUsers.janeDoe,
        modifier: commonUsers.davidBrown,
        registrationDate: new Date("2024-09-12T14:00:00Z"),
        modificationDate: new Date("2024-12-14T10:25:00Z"),
      }),
      mockProject(spaceOne, {
        code: "LUMINESCENCE_STUDY",
        permId: permId("20241005105500010-6010"),
        description:
          "Comprehensive luminescence studies and quantum yield mapping.",
        registrator: commonUsers.aliceWilson,
        modifier: commonUsers.janeDoe,
        registrationDate: new Date("2024-10-05T10:55:00Z"),
        modificationDate: new Date("2024-12-12T13:40:00Z"),
      }),
    ],
  },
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
      }),
      mockProject(nanoLab, {
        code: "THINFILM_ALD",
        permId: permId("20230314114000000-7102"),
        description: "Atomic layer deposition of oxide thin films.",
        registrator: commonUsers.bobSmith,
        modifier: commonUsers.aliceWilson,
        registrationDate: new Date("2023-03-14T11:40:00Z"),
        modificationDate: new Date("2024-11-28T14:05:00Z"),
      }),
    ],
  },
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
      }),
      mockProject(astroDet, {
        code: "DAQ_CAL",
        permId: permId("20230520151000000-7104"),
        description: "Calibration and validation of DAQ electronics.",
        registrator: commonUsers.davidBrown,
        modifier: commonUsers.charlesLi,
        registrationDate: new Date("2023-05-20T15:10:00Z"),
        modificationDate: new Date("2024-12-01T10:35:00Z"),
      }),
    ],
  },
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
      }),
      mockProject(teachLabs, {
        code: "ELEC_GP",
        permId: permId("20210312111500000-7106"),
        description: "Electronics lab experiments and measurement training.",
        registrator: commonUsers.mariaGarcia,
        modifier: commonUsers.sophiaDavis,
        registrationDate: new Date("2021-03-12T11:15:00Z"),
        modificationDate: new Date("2024-10-22T09:40:00Z"),
      }),
    ],
  },
];
