/**
 * `COLLECTION`, the type every ELN has. Properties as on openBIS 7.1; on
 * 20.10 their codes start with `$`.
 */
import type { MockCollectionType } from "./MockCollectionType";

export const defaultCollectionType: MockCollectionType = {
  code: "COLLECTION",
  description: "Collection of the ELN without properties of its own.",
  assignments: [
    {
      propertyType: {
        code: "NAME",
        label: "Name",
        description: "Name",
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
        code: "DEFAULT_OBJECT_TYPE",
        label: "Default object type",
        description:
          "Enter the code of the object type for which the collection is used",
        dataType: "VARCHAR",
        managedInternally: true,
      },
      mandatory: false,
      section: "General info",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "DEFAULT_COLLECTION_VIEW",
        label: "Default collection view",
        description: "Default view for experiments of the type collection",
        dataType: "CONTROLLEDVOCABULARY",
        managedInternally: true,
        vocabularyTerms: [
          { code: "FORM_VIEW", label: "Form view", official: true },
          { code: "LIST_VIEW", label: "List view", official: true },
        ],
      },
      mandatory: false,
      section: "General info",
      ordinal: 3,
      showInEditView: true,
    },
  ],
  values: {
    OLD_RUNS: {
      NAME: "Runs before 2023",
      DEFAULT_OBJECT_TYPE: "QUANTUM_DOT_SAMPLE",
      DEFAULT_COLLECTION_VIEW: "LIST_VIEW",
    },
  },
};
