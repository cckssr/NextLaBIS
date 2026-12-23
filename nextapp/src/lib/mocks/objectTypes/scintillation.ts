/**
 * Scintillation measurements on CsPbBr₃ perovskite nanocrystal films.
 * Covers vocabularies with unofficial terms, ARRAY_STRING, ARRAY_TIMESTAMP,
 * TIMESTAMP, HYPERLINK, a managedInternally property that users edit and a
 * REAL whose unit is only in the description.
 */
import type { OpenbisObject, OpenbisPermId } from "@/lib/model/OpenBISModel";
import type { VocabularyTerm } from "@/lib/properties/model";
import { commonUsers } from "../commonUsers";
import type { MockObjectType } from "./MockObjectType";

export const radiationSourceTerms: VocabularyTerm[] = [
  { code: "CS137", label: "¹³⁷Cs (662 keV γ)", official: true },
  { code: "AM241", label: "²⁴¹Am (59.5 keV γ, α)", official: true },
  { code: "CO60", label: "⁶⁰Co (1.17 and 1.33 MeV γ)", official: true },
  {
    code: "XRAY_50KV",
    label: "X-ray tube, 50 kV",
    description: "Tungsten anode, continuous spectrum.",
    official: true,
  },
  { code: "SR90_PENDING", label: "Sr-90 (pending approval)", official: false },
  {
    code: "SYNCHROTRON_PENDING",
    label: "Synchrotron beamline (pending approval)",
    description: "Added by a user, waiting for approval by an admin.",
    official: false,
  },
];

export const photodetectorTerms: VocabularyTerm[] = [
  { code: "PMT_BIALKALI", label: "Photomultiplier, bialkali", official: true },
  {
    code: "PMT_SUPER_BIALKALI",
    label: "Photomultiplier, super bialkali",
    official: true,
  },
  { code: "SIPM", label: "Silicon photomultiplier (SiPM)", official: true },
  { code: "MCP_PMT", label: "Microchannel plate PMT", official: true },
];

export const scintillationType: MockObjectType = {
  code: "SCINTILLATION",
  description: "Scintillation performance of one nanocrystal film.",
  field: "Radiation and particle detection",
  assignments: [
    {
      propertyType: { code: "NAME", label: "Name", dataType: "VARCHAR" },
      mandatory: true,
      section: "Scintillator film",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.BARCODE",
        label: "Barcode",
        description: "Label on the film holder.",
        dataType: "VARCHAR",
        managedInternally: true,
      },
      mandatory: false,
      section: "Scintillator film",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.FILM_THICKNESS_UM",
        label: "Film thickness (µm)",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Scintillator film",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.ENCAPSULATED",
        label: "Encapsulated",
        description: "The film is sealed against moisture.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Scintillator film",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.SUBSTRATE",
        label:
          "Substrate material and surface treatment of the film carrier before coating",
        description:
          "As stated by the supplier, followed by the cleaning or plasma step.",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "Scintillator film",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.FILM_PREPARATION",
        label: "Film preparation",
        description: "Coating method, solvent and drying conditions.",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: true,
      section: "Scintillator film",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.RADIATION_SOURCE",
        label: "Radiation source",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: radiationSourceTerms,
      },
      mandatory: true,
      section: "Irradiation and detection",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.DOSE_RATE_UGY_S",
        label: "Dose rate (µGy/s)",
        description: "Air kerma rate at the film position.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Irradiation and detection",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.DETECTOR",
        label: "Photodetector",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: photodetectorTerms,
      },
      mandatory: true,
      section: "Irradiation and detection",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.LIGHT_YIELD",
        label: "Light yield (photons/MeV)",
        description:
          "Number of scintillation photons per MeV of deposited energy. It is determined relative to a reference crystal measured in the same geometry and corrected for the spectral response of the photodetector. Thin films do not stop high-energy γ radiation completely, so the deposited energy has to be simulated. Expect an uncertainty of about 15 %.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.DECAY_TIME_NS",
        label: "Decay time (ns)",
        description: "Effective (intensity-averaged) decay time.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.RISE_TIME_PS",
        label: "Rise time (ps)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.ENERGY_RESOLUTION",
        label: "Energy resolution at 662 keV (%)",
        description: "FWHM of the photopeak divided by its position.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.EMISSION_MAXIMUM",
        label: "Emission maximum",
        description: "Wavelength of the radioluminescence maximum in nm.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.MEASURED_AT",
        label: "Measured at",
        description: "Start of the acquisition.",
        dataType: "TIMESTAMP",
      },
      mandatory: true,
      section: "Acquisition",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.IRRADIATION_STARTS",
        label: "Irradiation start times",
        dataType: "ARRAY_TIMESTAMP",
      },
      mandatory: false,
      section: "Acquisition",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.OPERATORS",
        label: "Operators",
        description: "Everyone present during the irradiation.",
        dataType: "ARRAY_STRING",
      },
      mandatory: false,
      section: "Acquisition",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.PROTOCOL_URL",
        label: "Measurement protocol",
        description: "Link to the written measurement protocol.",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "Acquisition",
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.SAFETY_PROTOCOL_URL",
        label:
          "Radiation protection instruction for the source and the irradiation room used (URL)",
        description: "Instruction the operators were briefed on.",
        dataType: "HYPERLINK",
      },
      mandatory: true,
      section: "Acquisition",
      ordinal: 19,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SCINTILLATION.ACQUISITION_LOG",
        label: "Acquisition log",
        description: "Written by the script of the data acquisition.",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: true,
      section: "Acquisition",
      ordinal: 20,
      showInEditView: true,
      plugin: { name: "DAQ_LOG", type: "MANAGED_PROPERTY" },
    },
    {
      propertyType: {
        code: "SCINTILLATION.DATA_RECORD_URL",
        label: "Data record",
        description: "Computed by openBIS from the barcode.",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "Acquisition",
      ordinal: 21,
      showInEditView: true,
      plugin: { name: "DATA_RECORD_FROM_BARCODE", type: "DYNAMIC_PROPERTY" },
    },
  ],
  values: {
    QD_PL_SCINT_001: {
      NAME: "CsPbBr₃ NC film, 150 µm",
      "SCINTILLATION.BARCODE": "SC-2026-000147",
      "SCINTILLATION.FILM_THICKNESS_UM": "150.0",
      "SCINTILLATION.ENCAPSULATED": "true",
      "SCINTILLATION.SUBSTRATE": "Fused silica, O₂ plasma",
      "SCINTILLATION.FILM_PREPARATION":
        "Drop cast from toluene (50 mg/mL).\nDried under N₂ for 12 h.",
      "SCINTILLATION.RADIATION_SOURCE": "CS137",
      "SCINTILLATION.DOSE_RATE_UGY_S": "0.012",
      "SCINTILLATION.DETECTOR": "PMT_SUPER_BIALKALI",
      "SCINTILLATION.LIGHT_YIELD": "21000.0",
      "SCINTILLATION.DECAY_TIME_NS": "8.4",
      "SCINTILLATION.RISE_TIME_PS": "160.0",
      "SCINTILLATION.ENERGY_RESOLUTION": "18.5",
      "SCINTILLATION.EMISSION_MAXIMUM": "524.0",
      "SCINTILLATION.MEASURED_AT": "2026-02-04 08:30:00 +0000",
      "SCINTILLATION.IRRADIATION_STARTS": [
        "2026-02-04 08:30:00 +0000",
        "2026-02-04 10:00:00 +0000",
        "2026-02-04 13:45:00 +0000",
      ],
      "SCINTILLATION.OPERATORS": ["Dr. Wilson", "Prof. Davis"],
      "SCINTILLATION.PROTOCOL_URL":
        "https://example.org/protocols/scintillation-v3",
      "SCINTILLATION.SAFETY_PROTOCOL_URL":
        "https://example.org/radiation-protection/cs137-room-b12",
      "SCINTILLATION.ACQUISITION_LOG":
        "08:30 high voltage on (-850 V).\n08:45 background recorded.\n10:00 source in position.",
      "SCINTILLATION.DATA_RECORD_URL":
        "https://example.org/records/SC-2026-000147",
    },
    QD_PL_SCINT_002: {
      NAME: "CsPbBr₃ NC film without encapsulation",
      "SCINTILLATION.FILM_THICKNESS_UM": "85.0",
      "SCINTILLATION.ENCAPSULATED": "false",
      "SCINTILLATION.SUBSTRATE": "Soda-lime glass, ethanol rinse",
      "SCINTILLATION.FILM_PREPARATION": "Spin coated at 1500 rpm for 60 s.",
      "SCINTILLATION.RADIATION_SOURCE": "XRAY_50KV",
      "SCINTILLATION.DOSE_RATE_UGY_S": "2.5",
      "SCINTILLATION.DETECTOR": "SIPM",
      "SCINTILLATION.DECAY_TIME_NS": "12.1",
      "SCINTILLATION.MEASURED_AT": "2026-02-19 14:05:00 +0000",
      "SCINTILLATION.OPERATORS": ["Dr. Wilson"],
      "SCINTILLATION.ACQUISITION_LOG": "14:05 acquisition started.",
    },
  },
  invalidValues: {
    "SCINTILLATION.LIGHT_YIELD": "21,000",
    "SCINTILLATION.DECAY_TIME_NS": "8.4 ns",
    "SCINTILLATION.RADIATION_SOURCE": "NA22",
    "SCINTILLATION.PROTOCOL_URL": "see lab notebook",
    "SCINTILLATION.MEASURED_AT": "yesterday afternoon",
  },
  objects: (
    [
      [
        "QD_PL_SCINT_001",
        "20260204083000001-9211",
        "Scintillation of an encapsulated CsPbBr₃ nanocrystal film",
        "2026-02-04T08:30:00Z",
      ],
      [
        "QD_PL_SCINT_002",
        "20260219140500002-9212",
        "X-ray excited luminescence of an unsealed CsPbBr₃ nanocrystal film",
        "2026-02-19T14:05:00Z",
      ],
    ] as const
  ).map(
    ([code, permId, description, date]): OpenbisObject => ({
      kind: "OBJECT",
      code,
      permId: permId as OpenbisPermId,
      description,
      registratedBy: commonUsers.aliceWilson,
      modifiedBy: commonUsers.sophiaDavis,
      registrationDate: new Date(date),
      modificationDate: new Date(date),
      projectIdentifier: "QD_CHAR_2024",
      collectionIdentifier: "QD_PHOTOLUMINESCENCE",
      objectType: "SCINTILLATION",
      tags: ["scintillator", "CsPbBr3"],
      frozenForDatasets: false,
      frozenForParents: false,
      frozenForChildren: false,
      frozenForComponents: false,
    }),
  ),
};
