import type { PropertyAssignment } from "@/lib/properties/model";

/** Properties every dataset type of the ELN has. */
export const elnDatasetAssignments: PropertyAssignment[] = [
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
      code: "NOTES",
      label: "Notes",
      dataType: "MULTILINE_VARCHAR",
    },
    mandatory: false,
    section: "General info",
    ordinal: 2,
    showInEditView: true,
  },
];
