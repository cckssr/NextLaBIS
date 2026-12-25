/**
 * Laboratory instruments as reference targets of OBJECT properties. They are
 * not objects of a collection. Covers a unique and a pattern-checked
 * property, past and future due dates, and references with a very long name
 * and without a name.
 */
import type { VocabularyTerm } from "@/lib/properties/model";
import type { ObjectReferenceOption } from "@/lib/properties/codecs/objectCodecs";
import type { MockObjectType } from "./MockObjectType";

export const instrumentLocationTerms: VocabularyTerm[] = [
  { code: "OPTICS_LAB", label: "Optics lab (R 1.12)", official: true },
  { code: "CRYO_LAB", label: "Cryogenic lab (R 0.07)", official: true },
  { code: "XRAY_LAB", label: "X-ray lab (R 0.21)", official: true },
  { code: "TESTING_HALL", label: "Mechanical testing hall", official: true },
  { code: "MICROSCOPY", label: "Microscopy centre", official: true },
  {
    code: "CONTAINER_PENDING",
    label: "Outdoor container (pending approval)",
    official: false,
  },
];

export const instrumentObjects: ObjectReferenceOption[] = [
  {
    permId: "20250902090000101-9101",
    identifier: "/LAB/EQUIPMENT/SPECTROMETER_02",
    code: "SPECTROMETER_02",
    objectTypeCode: "SPECTROMETER",
    name: "UV-Vis-NIR spectrophotometer",
  },
  {
    permId: "20250902090500102-9102",
    identifier: "/LAB/EQUIPMENT/SQUID_01",
    code: "SQUID_01",
    objectTypeCode: "SQUID_MAGNETOMETER",
    name: "7 T SQUID magnetometer",
  },
  {
    permId: "20250902091000103-9103",
    identifier: "/LAB/EQUIPMENT/DIFFRACTOMETER_01",
    code: "DIFFRACTOMETER_01",
    objectTypeCode: "DIFFRACTOMETER",
    name: "Powder X-ray diffractometer (Cu Kα)",
  },
  {
    permId: "20250902091500104-9104",
    identifier: "/LAB/EQUIPMENT/TENSILE_01",
    code: "TENSILE_01",
    objectTypeCode: "TENSILE_TEST_MACHINE",
    name: "Universal testing machine, 100 kN",
  },
  {
    permId: "20250902092000105-9105",
    identifier: "/LAB/EQUIPMENT/LOAD_CELL_01",
    code: "LOAD_CELL_01",
    objectTypeCode: "LOAD_SENSOR",
  },
  {
    permId: "20250902092500106-9106",
    identifier: "/LAB/EQUIPMENT/SMU_01",
    code: "SMU_01",
    objectTypeCode: "SOURCE_MEASURE_UNIT",
    name: "Source measure unit",
  },
  {
    permId: "20250902093000107-9107",
    identifier: "/LAB/EQUIPMENT/IR_CAMERA_01",
    code: "IR_CAMERA_01",
    objectTypeCode: "IR_CAMERA",
    name: "Cooled mid-wave infrared camera",
  },
  {
    permId: "20250902093500108-9108",
    identifier: "/LAB/EQUIPMENT/SEM_01",
    code: "SEM_01",
    objectTypeCode: "ELECTRON_MICROSCOPE",
    name: "Field-emission scanning electron microscope with energy-dispersive X-ray spectroscopy, electron backscatter diffraction and in-situ heating stage",
  },
];

export const instrumentsType: MockObjectType = {
  code: "INSTRUMENT",
  description: "Measuring and testing instrument of the laboratory.",
  field: "Laboratory instruments",
  assignments: [
    {
      propertyType: {
        code: "NAME",
        label: "Name",
        description: "Name shown in lists and reference fields.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "General",
      ordinal: 1,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.MANUFACTURER",
        label: "Manufacturer",
        description: "Company that built the instrument.",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "General",
      ordinal: 2,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.MODEL",
        label: "Model",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "General",
      ordinal: 3,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.SUPPLIER",
        label: "Supplier",
        description: "Vendor the instrument was bought from.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "General",
      ordinal: 4,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.SERIAL_NUMBER",
        label: "Serial number",
        description: "Serial number on the type plate.",
        dataType: "VARCHAR",
      },
      mandatory: true,
      section: "Identification",
      ordinal: 5,
      showInEditView: true,
      unique: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.INVENTORY_NUMBER",
        label: "Inventory number",
        description: "Institute inventory number, INV- followed by six digits.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "Identification",
      ordinal: 6,
      showInEditView: true,
      pattern: "^INV-[0-9]{6}$",
      patternType: "PATTERN",
    },
    {
      propertyType: {
        code: "INSTRUMENT.ACQUISITION_DATE",
        label: "Acquisition date",
        dataType: "DATE",
      },
      mandatory: false,
      section: "Identification",
      ordinal: 7,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.CALIBRATION_DATE",
        label: "Last calibration",
        description: "Date of the last successful calibration.",
        dataType: "DATE",
      },
      mandatory: false,
      section: "Calibration",
      ordinal: 8,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.NEXT_CALIBRATION",
        label: "Next calibration due",
        description:
          "After this date the instrument must be recalibrated before use.",
        dataType: "DATE",
      },
      mandatory: false,
      section: "Calibration",
      ordinal: 9,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.MANUAL_URL",
        label: "Manual",
        dataType: "HYPERLINK",
      },
      mandatory: false,
      section: "Calibration",
      ordinal: 10,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.LOCATION",
        label: "Location",
        description: "Room the instrument is installed in.",
        dataType: "CONTROLLEDVOCABULARY",
        vocabularyTerms: instrumentLocationTerms,
      },
      mandatory: true,
      section: "Operation",
      ordinal: 11,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.RESPONSIBLE_PERSON",
        label: "Responsible person",
        description: "Contact for bookings, training and faults.",
        dataType: "VARCHAR",
      },
      mandatory: false,
      section: "Operation",
      ordinal: 12,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.OPERATING_HOURS",
        label: "Operating hours (h)",
        dataType: "INTEGER",
      },
      mandatory: false,
      section: "Operation",
      ordinal: 13,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.IN_SERVICE",
        label: "In service",
        description:
          "Whether the instrument can currently be used. Set this to false while it is being repaired or recalibrated, or after it has been decommissioned. Measurements recorded on an instrument that is out of service should be checked by the responsible person. The value does not change booking entries automatically.",
        dataType: "BOOLEAN",
      },
      mandatory: false,
      section: "Operation",
      ordinal: 14,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.NOTES",
        label: "Notes",
        dataType: "MULTILINE_VARCHAR",
      },
      mandatory: false,
      section: "Operation",
      ordinal: 15,
      showInEditView: true,
    },
    {
      propertyType: {
        code: "INSTRUMENT.REFERENCE_MATERIAL",
        label:
          "Reference material used for the calibration of the absorption spectrometer",
        description: "Legacy openBIS material; read-only in NextLaBIS.",
        dataType: "MATERIAL",
      },
      mandatory: true,
      section: "Calibration",
      ordinal: 16,
      showInEditView: true,
    },
  ],
  values: {
    SPECTROMETER_02: {
      "INSTRUMENT.REFERENCE_MATERIAL": "HOLMIUM_OXIDE_GLASS (CHEMICAL)",
      NAME: "UV-Vis-NIR spectrophotometer",
      "INSTRUMENT.MANUFACTURER": "Example Optics GmbH",
      "INSTRUMENT.MODEL": "Spectra 3000",
      "INSTRUMENT.SUPPLIER": "Example Lab Supply",
      "INSTRUMENT.SERIAL_NUMBER": "EO3000-04127",
      "INSTRUMENT.INVENTORY_NUMBER": "INV-004127",
      "INSTRUMENT.ACQUISITION_DATE": "2021-04-15",
      "INSTRUMENT.CALIBRATION_DATE": "2025-10-06",
      "INSTRUMENT.NEXT_CALIBRATION": "2026-10-06",
      "INSTRUMENT.MANUAL_URL": "https://example.com/manuals/spectra-3000.pdf",
      "INSTRUMENT.LOCATION": "OPTICS_LAB",
      "INSTRUMENT.RESPONSIBLE_PERSON": "Dr. Garcia",
      "INSTRUMENT.OPERATING_HOURS": "3812",
      "INSTRUMENT.IN_SERVICE": "true",
      "INSTRUMENT.NOTES":
        "Deuterium lamp replaced in 2025-10.\nRun a baseline correction after 30 min warm-up.",
    },
    SQUID_01: {
      NAME: "7 T SQUID magnetometer",
      "INSTRUMENT.MANUFACTURER": "Example Cryogenics Ltd.",
      "INSTRUMENT.MODEL": "MagSys 7",
      "INSTRUMENT.SERIAL_NUMBER": "MS7-0093",
      "INSTRUMENT.INVENTORY_NUMBER": "INV-002218",
      "INSTRUMENT.CALIBRATION_DATE": "2024-11-12",
      "INSTRUMENT.NEXT_CALIBRATION": "2025-11-12",
      "INSTRUMENT.LOCATION": "CRYO_LAB",
      "INSTRUMENT.OPERATING_HOURS": "21460",
      "INSTRUMENT.IN_SERVICE": "false",
      "INSTRUMENT.NOTES":
        "Calibration overdue.\nHelium recondenser under repair.",
    },
    LOAD_CELL_01: {
      "INSTRUMENT.MANUFACTURER": "Example Sensors AG",
      "INSTRUMENT.MODEL": "LC-100K",
      "INSTRUMENT.SERIAL_NUMBER": "LC100-55810",
      "INSTRUMENT.LOCATION": "TESTING_HALL",
      "INSTRUMENT.IN_SERVICE": "true",
    },
  },
  invalidValues: {
    "INSTRUMENT.INVENTORY_NUMBER": "4127",
    "INSTRUMENT.CALIBRATION_DATE": "06.10.2025",
    "INSTRUMENT.OPERATING_HOURS": "ca. 3800",
    "INSTRUMENT.LOCATION": "BASEMENT",
    "INSTRUMENT.MANUAL_URL": "in the drawer next to the instrument",
  },
  referenceObjects: instrumentObjects,
};
