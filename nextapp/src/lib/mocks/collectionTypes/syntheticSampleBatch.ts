/** A series of syntheses: goal, period, status and the precursor in use. */
import type { MockCollectionType } from "./MockCollectionType";

export const syntheticSampleBatchType: MockCollectionType = {
  code: "SYNTHETIC_SAMPLE_BATCH",
  description: "Samples synthesized as one series.",
  assignments: [
    {
      propertyType: {
        code: "NAME",
        label: "Name",
        dataType: "VARCHAR",
        managedInternally: true,
      },
      mandatory: true,
      section: "General",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SYNTHETIC_SAMPLE_BATCH.STATUS",
        label: "Status",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: [
          { code: "PLANNED", label: "Planned", official: true },
          { code: "RUNNING", label: "Running", official: true },
          { code: "COMPLETED", label: "Completed", official: true },
        ],
      },
      mandatory: true,
      section: "General",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SYNTHETIC_SAMPLE_BATCH.START_DATE",
        label: "Start date",
        dataType: "DATE",
      },
      mandatory: false,
      section: "General",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SYNTHETIC_SAMPLE_BATCH.END_DATE",
        label: "End date",
        dataType: "DATE",
      },
      mandatory: false,
      section: "General",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SYNTHETIC_SAMPLE_BATCH.PRECURSOR",
        label: "Precursor solution",
        description: "Used for all samples of the series.",
        dataType: "OBJECT",
        objectTypeCode: "PRECURSOR_SOLUTION",
      },
      mandatory: false,
      section: "Synthesis",
      ordinal: 5,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SYNTHETIC_SAMPLE_BATCH.TARGET_WAVELENGTH_NM",
        label: "Target emission wavelength (nm)",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Synthesis",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "SYNTHETIC_SAMPLE_BATCH.DESCRIPTION",
        label: "Description",
        description: "Goal of the series and what differs between the samples.",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Synthesis",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XMLCOMMENTS",
        label: "Comments",
        description: "Comments log",
        dataType: "XML",
        managedInternally: true,
      },
      mandatory: false,
      ordinal: 8,
      showInEditView: false,
    },
  ],
  values: {
    QD_BATCH_001: {
      NAME: "CdSe/ZnS core-shell series 2024",
      "SYNTHETIC_SAMPLE_BATCH.STATUS": "COMPLETED",
      "SYNTHETIC_SAMPLE_BATCH.START_DATE": "2024-01-15",
      "SYNTHETIC_SAMPLE_BATCH.END_DATE": "2024-03-28",
      "SYNTHETIC_SAMPLE_BATCH.PRECURSOR": "20260110101500017-7017",
      "SYNTHETIC_SAMPLE_BATCH.TARGET_WAVELENGTH_NM": "595",
      "SYNTHETIC_SAMPLE_BATCH.DESCRIPTION":
        "Influence of the shell growth time on quantum yield.\nAll samples come from the same core batch; only the time at 220 °C differs.",
      XMLCOMMENTS:
        '<root><commentEntry date="1711530000000" person="jane.doe">Sample 4 was opened in air. Leave it out of the comparison.</commentEntry><commentEntry date="1711616400000" person="john.doe">Repeated as sample 7.</commentEntry></root>',
    },
    QD_BATCH_002: {
      NAME: "PbS size series",
      "SYNTHETIC_SAMPLE_BATCH.STATUS": "RUNNING",
      "SYNTHETIC_SAMPLE_BATCH.START_DATE": "2024-02-02",
    },
  },
};
