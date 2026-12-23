/**
 * Reference materials of the laboratory inventory: internally managed
 * properties (NAME, XML comments and annotations), a unique lot number, a
 * "PATTERN" on the CAS number and expiry dates in the past and future.
 */
import type { MockObjectType } from "./MockObjectType";

export const referenceSupplierTerms = [
  { code: "SIGMA_ALDRICH", label: "Sigma-Aldrich", official: true },
  { code: "THERMO_FISHER", label: "Thermo Fisher Scientific", official: true },
  { code: "CARL_ROTH", label: "Carl Roth", official: true },
  {
    code: "IN_HOUSE",
    label: "In-house",
    description: "Prepared in this laboratory.",
    official: false,
  },
];

export const referenceSampleType: MockObjectType = {
  code: "REFERENCE_SAMPLE",
  description: "Reference material or blank used to calibrate and compare.",
  field: "Laboratory inventory / reference materials",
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
        code: "REF_SUPPLIER",
        label: "Supplier",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: referenceSupplierTerms,
      },
      mandatory: false,
      section: "General",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "REF_LOT_NUMBER",
        label: "Lot number",
        description: "Lot number printed on the container.",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "General",
      ordinal: 3,
      showInEditView: true,
      unique: true,
    },
    {
      propertyType: {
        code: "REF_CERTIFIED",
        label: "Certified reference material",
        description: "A certificate of analysis states the property values.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "General",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "REF_CAS_NUMBER",
        label: "CAS number",
        description: "Chemical Abstracts Service registry number.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "Composition",
      ordinal: 5,
      showInEditView: true,
      pattern: "^[0-9]{2,7}-[0-9]{2}-[0-9]$",
      patternType: "PATTERN",
    },
    {
      propertyType: {
        code: "REF_CONCENTRATION_MG_ML",
        label: "Concentration (mg/mL)",
        dataType: "REAL",
      },
      mandatory: false,
      section: "Composition",
      ordinal: 6,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "REF_HAZARDOUS",
        label: "Hazardous",
        description: "Classified as a hazardous substance.",
        dataType: "BOOLEAN",
      },
      mandatory: true,
      section: "Safety and storage",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "REF_SAFETY_DATA_SHEET",
        label: "Safety data sheet",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "Safety and storage",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "REF_EXPIRES",
        label: "Expires",
        description:
          "After this time the material must no longer be used as a reference. An expired material may still serve for qualitative tests if it is labelled accordingly. Opening the container can shorten the shelf life, in which case the earlier date applies.",
        dataType: "TIMESTAMP",
      },
      mandatory: false,
      section: "Safety and storage",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "REF_STORAGE_INSTRUCTIONS",
        label: "Storage instructions",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Safety and storage",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "XMLCOMMENTS",
        label: "Comments",
        description: "Comment log of openBIS ELN.",
        dataType: "XML",
        managedInternally: true,
      },
      mandatory: false,
      section: "Internal",
      ordinal: 11,
      showInEditView: false,
    },
    {
      propertyType: {
        code: "ANNOTATIONS_STATE",
        label: "Annotations state",
        dataType: "XML",
        managedInternally: true,
      },
      mandatory: false,
      section: "Internal",
      ordinal: 12,
      showInEditView: false,
    },
  ],
  values: {
    QD_REF_CdSe: {
      NAME: "CdSe quantum dot reference",
      REF_SUPPLIER: "SIGMA_ALDRICH",
      REF_LOT_NUMBER: "LOT-X-48213",
      REF_CERTIFIED: "true",
      REF_CAS_NUMBER: "1306-24-7",
      REF_CONCENTRATION_MG_ML: "5.0",
      REF_HAZARDOUS: "true",
      REF_SAFETY_DATA_SHEET: "https://example.com/sds/cdse-toluene.pdf",
      REF_EXPIRES: "2027-05-31 00:00:00 +0000",
      REF_STORAGE_INSTRUCTIONS:
        "Store at 4 °C in the dark.\nKeep under argon.\nDo not freeze.",
      XMLCOMMENTS:
        '<root><commentEntry date="1764579600000" user="david.brown">Aliquot taken for the absorption calibration.</commentEntry></root>',
      ANNOTATIONS_STATE: "<root></root>",
    },
    QD_REF_Blank: {
      NAME: "Toluene blank",
      REF_SUPPLIER: "CARL_ROTH",
      REF_LOT_NUMBER: "LOT-T-90177",
      REF_CERTIFIED: "false",
      REF_CAS_NUMBER: "108-88-3",
      REF_HAZARDOUS: "true",
      REF_EXPIRES: "2025-11-30 00:00:00 +0000",
    },
  },
  invalidValues: {
    REF_CONCENTRATION_MG_ML: "5,0",
    REF_SUPPLIER: "ACME",
    REF_SAFETY_DATA_SHEET: "in the blue folder",
    REF_EXPIRES: "end of May",
    XMLCOMMENTS: "<root><commentEntry>",
  },
};
