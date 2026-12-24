/**
 * Tensile test (ISO 527-3) of quantum-dot/polymer composite films, with
 * bilingual descriptions, linked objects (restricted, unrestricted and one
 * unresolved reference) and a "PATTERN" assignment on the test ID.
 *
 * Property codes and labels adapted from bam-masterdata (BAMresearch/bam-masterdata), datamodel licensed CC BY 4.0, © Bundesanstalt für Materialforschung und -prüfung (BAM).
 */
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { commonUsers } from "../commonUsers";
import type { MockObjectType } from "./MockObjectType";

export const tensileTestStandardTerms = [
  {
    code: "ISO_527_3",
    label: "ISO 527-3",
    description: "Plastics: films and sheets // Kunststoffe: Folien und Tafeln",
    official: true,
  },
  {
    code: "ASTM_D882",
    label: "ASTM D882",
    description: "Thin plastic sheeting // Dünne Kunststofffolien",
    official: true,
  },
  {
    code: "ISO_6892_1",
    label: "ISO 6892-1",
    description:
      "Metallic materials at room temperature // Metallische Werkstoffe bei Raumtemperatur",
    official: true,
  },
];

export const tensileTestType: MockObjectType = {
  code: "TENSILE_TEST",
  description: "Tensile test of one test piece // Zugversuch an einer Probe",
  field: "Mechanics / materials testing",
  assignments: [
    {
      propertyType: {
        code: "TENSILE_TEST.ID",
        label: "Test ID",
        description:
          "Laboratory identifier of the test // Laborkennung des Versuchs",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "Test job details",
      ordinal: 1,
      showInEditView: true,
      pattern: "^TT-[0-9]{4}$",
      patternType: "PATTERN",
    },
    {
      propertyType: {
        code: "TENSILE_TEST.ORDER",
        label: "Test order",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "Test job details",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.DATE",
        label: "Test date",
        description: "Day of the test // Tag der Prüfung",
        dataType: "DATE",
      },
      mandatory: true,
      section: "Test job details",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.STANDARD_APPLIED",
        label: "Test standard applied",
        description:
          "Was the test performed according to a test standard? // Wurde nach einer Prüfnorm geprüft?",
        dataType: "BOOLEAN",
      },
      mandatory: true,
      section: "Test parameters",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.STANDARD",
        label: "Test standard",
        description: "Applied test standard // Angewandte Prüfnorm",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: tensileTestStandardTerms,
      },
      mandatory: false,
      section: "Test parameters",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.TESTING_RATE_MM_MIN",
        label: "Test speed (mm/min)",
        description: "Crosshead speed // Traversengeschwindigkeit",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Test parameters",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.GAUGE_LENGTH_MM",
        label: "Gauge length (mm)",
        description: "Original gauge length L₀ // Anfangsmesslänge L₀",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Test parameters",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.SPECIFIED_TEMPERATURE",
        label: "Test temperature (°C)",
        description: "Specified test temperature // Vorgegebene Prüftemperatur",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Test parameters",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.RELATIVE_HUMIDITY",
        label: "Relative humidity (%)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Test parameters",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.LINK_TESTPIECE",
        label: "Test piece",
        description: "Tested test piece // Geprüfte Probe",
        dataType: "OBJECT",
        objectTypeCode: "TENSILE_TEST_PIECE",
      },
      mandatory: true,
      section: "Linked objects",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.LINK_TESTMACHINE",
        label: "Test machine",
        description: "Universal testing machine // Universalprüfmaschine",
        dataType: "OBJECT",
        objectTypeCode: "TENSILE_TEST_MACHINE",
      },
      mandatory: false,
      section: "Linked objects",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.LINK_LOAD_SENSOR",
        label: "Load sensor",
        description: "Force transducer // Kraftaufnehmer",
        dataType: "OBJECT",
        objectTypeCode: "LOAD_SENSOR",
      },
      mandatory: false,
      section: "Linked objects",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.LINK_LABORATORYCONDITIONS",
        label: "Laboratory conditions",
        description:
          "Any object documenting the conditions // Beliebiges Objekt zur Dokumentation der Bedingungen",
        dataType: "OBJECT",
      },
      mandatory: false,
      section: "Linked objects",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.YOUNGS_MODULUS_GPA",
        label: "Young's modulus (GPa)",
        description:
          "Slope of the stress-strain curve in the elastic region // Steigung der Spannungs-Dehnungs-Kurve im elastischen Bereich. ISO 527-1 evaluates it as the secant between strains of 0.05 % and 0.25 %. Without an extensometer the value includes the compliance of the machine and is only comparable within one test setup. // Ohne Extensometer enthält der Wert die Maschinennachgiebigkeit und ist nur innerhalb eines Prüfaufbaus vergleichbar.",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.STRENGTH_MPA",
        label: "Tensile strength (MPa)",
        description:
          "Maximum engineering stress // Maximale technische Spannung",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.ELONGATION_AT_BREAK",
        label: "Elongation at break (%)",
        description: "Nominal strain at break // Nominelle Bruchdehnung",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Results",
      ordinal: 16,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.INTERRUPTION_COURSE",
        label: "Interruption course",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Results",
      ordinal: 17,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.CONDITIONING_START",
        label:
          "Date on which conditioning of the test piece in the standard climate started (calendar day)",
        description:
          "Test pieces are stored at 23 °C and 50 % relative humidity before the test // Proben lagern vor der Prüfung im Normalklima 23/50",
        dataType: "DATE",
      },
      mandatory: true,
      section: "Test parameters",
      ordinal: 18,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "TENSILE_TEST.REPORT_DUE_DATE",
        label: "Report due",
        description:
          "Computed from the test date: 14 days later // Aus dem Prüfdatum berechnet: 14 Tage später",
        dataType: "DATE",
      },
      mandatory: false,
      section: "Test job details",
      ordinal: 19,
      showInEditView: true,
      plugin: { name: "REPORT_DUE_FROM_TEST_DATE", type: "DYNAMIC_PROPERTY" },
    },
    {
      propertyType: {
        code: "TENSILE_TEST.CROSS_SECTION_MM2",
        label: "Initial cross-section (mm²)",
        description:
          "Computed from width and thickness of the test piece // Aus Breite und Dicke der Probe berechnet",
        dataType: "REAL",
      },
      mandatory: true,
      section: "Test parameters",
      ordinal: 20,
      showInEditView: true,
      plugin: { name: "CROSS_SECTION_FROM_GEOMETRY", type: "DYNAMIC_PROPERTY" },
    },
  ],
  values: {
    QD_ST_TT_001: {
      "TENSILE_TEST.ID": "TT-0001",
      "TENSILE_TEST.ORDER": "ORDER-2026-014",
      "TENSILE_TEST.DATE": "2026-01-22",
      "TENSILE_TEST.STANDARD_APPLIED": "true",
      "TENSILE_TEST.STANDARD": "ISO_527_3",
      "TENSILE_TEST.TESTING_RATE_MM_MIN": "5.0",
      "TENSILE_TEST.GAUGE_LENGTH_MM": "50.0",
      "TENSILE_TEST.SPECIFIED_TEMPERATURE": "23.0",
      "TENSILE_TEST.RELATIVE_HUMIDITY": "50.0",
      "TENSILE_TEST.LINK_TESTPIECE": "20260112090000000-7201",
      "TENSILE_TEST.LINK_TESTMACHINE": "20230510080000000-7202",
      "TENSILE_TEST.LINK_LOAD_SENSOR": "20230510081500000-7203",
      "TENSILE_TEST.LINK_LABORATORYCONDITIONS": "20260122070000000-7204",
      "TENSILE_TEST.YOUNGS_MODULUS_GPA": "2.84",
      "TENSILE_TEST.STRENGTH_MPA": "54.7",
      "TENSILE_TEST.ELONGATION_AT_BREAK": "4.3",
      "TENSILE_TEST.INTERRUPTION_COURSE":
        "Run to failure without interruption.\nFracture inside the gauge length.",
      "TENSILE_TEST.CONDITIONING_START": "2026-01-19",
      "TENSILE_TEST.REPORT_DUE_DATE": "2026-02-05",
      "TENSILE_TEST.CROSS_SECTION_MM2": "0.5",
    },
    QD_ST_TT_002: {
      "TENSILE_TEST.ID": "TT-0002",
      "TENSILE_TEST.DATE": "2026-02-05",
      "TENSILE_TEST.STANDARD_APPLIED": "false",
      "TENSILE_TEST.TESTING_RATE_MM_MIN": "1.0",
      "TENSILE_TEST.GAUGE_LENGTH_MM": "50.0",
      "TENSILE_TEST.SPECIFIED_TEMPERATURE": "23.0",
      "TENSILE_TEST.LINK_TESTPIECE": "20250101000000099-9999",
      "TENSILE_TEST.CONDITIONING_START": "2026-02-02",
    },
  },
  invalidValues: {
    "TENSILE_TEST.GAUGE_LENGTH_MM": "50,0",
    "TENSILE_TEST.DATE": "22.01.2026",
    "TENSILE_TEST.STANDARD": "DIN_53455",
    "TENSILE_TEST.STANDARD_APPLIED": "yes",
    "TENSILE_TEST.LINK_TESTMACHINE": "machine in hall 3",
  },
  objects: [
    {
      kind: "OBJECT",
      code: "QD_ST_TT_001",
      permId: "20260122093000000-6101" as OpenbisPermId,
      description: "Tensile test of a CdSe/PMMA composite film, unaged",
      registratedBy: commonUsers.mariaGarcia,
      modifiedBy: commonUsers.davidBrown,
      registrationDate: new Date("2026-01-22T09:30:00Z"),
      modificationDate: new Date("2026-01-23T14:10:00Z"),
      projectIdentifier: "QD_CHAR_2024",
      collectionIdentifier: "QD_STABILITY_TEST",
      objectType: "TENSILE_TEST",
      tags: ["tensile", "composite-film"],
      frozenForDatasets: false,
      frozenForParents: false,
      frozenForChildren: false,
      frozenForComponents: false,
    },
    {
      kind: "OBJECT",
      code: "QD_ST_TT_002",
      permId: "20260205101500000-6102" as OpenbisPermId,
      description: "Tensile test of a composite film after UV ageing",
      registratedBy: commonUsers.davidBrown,
      modifiedBy: commonUsers.davidBrown,
      registrationDate: new Date("2026-02-05T10:15:00Z"),
      modificationDate: new Date("2026-02-05T10:15:00Z"),
      projectIdentifier: "QD_CHAR_2024",
      collectionIdentifier: "QD_STABILITY_TEST",
      objectType: "TENSILE_TEST",
      tags: ["tensile", "uv-aged"],
      frozenForDatasets: false,
      frozenForParents: false,
      frozenForChildren: false,
      frozenForComponents: false,
    },
  ],
  referenceObjects: [
    {
      permId: "20260112090000000-7201",
      identifier: "/LAB/QUANTUM_DOTS/TP_FILM_001",
      code: "TP_FILM_001",
      objectTypeCode: "TENSILE_TEST_PIECE",
      name: "CdSe/PMMA film strip 1",
    },
    {
      permId: "20230510080000000-7202",
      identifier: "/LAB/INSTRUMENTS/UTM_01",
      code: "UTM_01",
      objectTypeCode: "TENSILE_TEST_MACHINE",
      name: "Universal testing machine 10 kN",
    },
    {
      permId: "20230510081500000-7203",
      identifier: "/LAB/INSTRUMENTS/LOAD_CELL_500N",
      code: "LOAD_CELL_500N",
      objectTypeCode: "LOAD_SENSOR",
      name: "Load cell 500 N",
    },
    {
      permId: "20260122070000000-7204",
      identifier: "/LAB/QUANTUM_DOTS/CLIMATE_2026_01_22",
      code: "CLIMATE_2026_01_22",
      objectTypeCode: "ENVIRONMENTAL_CONDITIONS",
    },
  ],
};
