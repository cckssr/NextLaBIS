/** Files as an instrument wrote them. */
import { elnDatasetAssignments } from "./elnAssignments";
import type { MockDatasetType } from "./MockDatasetType";

export const rawDataType: MockDatasetType = {
  code: "RAW_DATA",
  description: "Files as an instrument wrote them.",
  assignments: [
    ...elnDatasetAssignments,
    {
      propertyType: {
        code: "RAW_DATA.INSTRUMENT",
        label: "Instrument",
        dataType: "OBJECT",
        objectTypeCode: "INSTRUMENT",
      },
      mandatory: false,
      section: "Measurement",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "RAW_DATA.INTEGRATION_TIME",
        label: "Integration time (s)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Measurement",
      ordinal: 4,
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
      ordinal: 5,
      showInEditView: false,
    },
  ],
  values: {
    "20240116101500001-6001": {
      NAME: "Absorption spectrum, batch 1",
      NOTES: "Measured in toluene.\nBaseline taken before the series.",
      "RAW_DATA.INSTRUMENT": "20260201120000001-8001",
      "RAW_DATA.INTEGRATION_TIME": "0.5",
      XMLCOMMENTS:
        '<root><commentEntry date="1768475700000" person="maria.garcia">Baseline drifts above 700 nm. Use only the range below.</commentEntry></root>',
    },
    "20240203090000003-6003": {
      NAME: "Emission of PbS dots at room temperature",
      "RAW_DATA.INTEGRATION_TIME": "2.0",
    },
    // Uploaded without a name: the page shows the code as title.
    "20240116101500001-6101": { "RAW_DATA.INTEGRATION_TIME": "0.5" },
  },
};
