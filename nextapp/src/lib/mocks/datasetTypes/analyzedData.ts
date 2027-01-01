/** Results computed from other datasets. */
import { elnDatasetAssignments } from "./elnAssignments";
import type { MockDatasetType } from "./MockDatasetType";

export const analyzedDataType: MockDatasetType = {
  code: "ANALYZED_DATA",
  description: "Results computed from other datasets.",
  assignments: [
    ...elnDatasetAssignments,
    {
      propertyType: {
        code: "ANALYZED_DATA.SOFTWARE",
        label: "Software",
        description: "Name and version of the program",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "Analysis",
      ordinal: 3,
      showInEditView: true,
    },
  ],
  values: {
    "20240117143000002-6002": {
      NAME: "Peak positions, batch 1",
      NOTES: "Two Gaussians fitted to the first exciton peak.",
      "ANALYZED_DATA.SOFTWARE": "peakfit 2.3",
    },
  },
};
