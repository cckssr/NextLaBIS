/** Measurements of one kind, with the ELN properties of an experiment. */
import type { MockCollectionType } from "./MockCollectionType";

export const characterizationDataType: MockCollectionType = {
  code: "CHARACTERIZATION_DATA",
  description: "Measurements of one method on several samples.",
  assignments: [
    {
      propertyType: {
        code: "NAME",
        label: "Name",
        dataType: "VARCHAR",
        managedInternally: true,
      },
      mandatory: false,
      section: "General info",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "FINISHED_FLAG",
        label: "Experiment completed",
        description: "Marks the experiment as finished",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "General info",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "CHARACTERIZATION_DATA.GOALS",
        label: "Goals",
        description: "Goals of the experiment",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Experimental details",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "CHARACTERIZATION_DATA.PUBLICATION",
        label: "Publication",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "References",
      ordinal: 4,
      showInEditView: true,
    },
  ],
  values: {
    QD_OPTICAL_PROPS: {
      NAME: "Optical properties of CdSe quantum dots",
      FINISHED_FLAG: "false",
      "CHARACTERIZATION_DATA.GOALS":
        "Absorption, emission and Raman spectra of all batches under the same conditions.",
      "CHARACTERIZATION_DATA.PUBLICATION":
        "https://example.org/cdse-optical-properties",
    },
    // Nobody named it: the page shows the code as title.
    QD_ELECTRONIC_CHAR: { FINISHED_FLAG: "true" },
  },
};
