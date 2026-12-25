/**
 * Entities for the side navigation: a teaching lab with short lists and long,
 * similar names, a research project with hundreds of samples, and an inventory.
 */
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type {
  LoadNavigationChildren,
  NavigationNode,
} from "@/lib/navigation/model";
import { selectNavigationChildren } from "@/lib/navigation/selectNavigationChildren";
import { permId } from "./entityBuilders";

const LAST_CHANGE = Date.UTC(2026, 1, 27, 15);
const DAY = 24 * 60 * 60 * 1000;

const childrenOf = new Map<string, NavigationNode[]>();
let counter = 0;

function add(
  parent: NavigationNode | null,
  kind: OpenbisEntityKind,
  code: string,
  name: string | null,
  daysAgo = 30,
): NavigationNode {
  counter += 1;
  const node: NavigationNode = {
    kind,
    permId: permId(
      kind === "SPACE" ? code : `20260101120000000-${9000 + counter}`,
    ),
    code,
    name,
    registrationDate: new Date(LAST_CHANGE - (daysAgo + 14) * DAY),
    modificationDate: new Date(LAST_CHANGE - daysAgo * DAY),
    hasChildren: kind === "OBJECT" ? false : undefined,
  };
  const key = parent?.permId ?? "";
  childrenOf.set(key, [...(childrenOf.get(key) ?? []), node]);
  if (parent) parent.hasChildren = true;
  return node;
}

const teaching = add(null, "SPACE", "TEACHING", null, 5);
const labCourse = add(teaching, "PROJECT", "BASIC_LAB_COURSE", null, 5);
for (const [index, name] of [
  "TK 47 Radioactivity",
  "TK 9 Heat pump",
  "TK 28 Magnetic circuits",
  "Gamma spectroscopy",
  "TK 16 Air density and vapour pressure",
].entries()) {
  add(
    labCourse,
    "COLLECTION",
    `BASIC_LAB_COURSE_EXP_${index + 2}`,
    name,
    10 + ((index * 3) % 5),
  );
}
const interferometer = add(
  labCourse,
  "COLLECTION",
  "BASIC_LAB_COURSE_EXP_1",
  "Michelson interferometer",
  1,
);
const interferometerEntries = [
  "42c Manual measurement",
  "42a Setup",
  "Michelson interferometer for the thermal expansion of metal rods",
  "42b Preliminary tests",
  "Michelson interferometer fine adjustment",
  "42e LED interference",
  "42d Spectrometer",
  "Michelson interferometer setup",
  "Interferometer with motorised mirror",
].map((name, index) =>
  add(interferometer, "OBJECT", `ENTRY${index + 1}`, name, index * 3),
);
add(interferometerEntries[0], "OBJECT", "ENTRY10", "Raw fringe counts", 1);
add(interferometerEntries[0], "OBJECT", "ENTRY11", "Evaluation", 1);
add(labCourse, "OBJECT", "ENTRY12", "Safety briefing", 60);

const optics = add(null, "SPACE", "QUANTUM_OPTICS", null, 8);
const dots = add(optics, "PROJECT", "QUANTUM_DOTS_2026", null, 8);
const batch = add(
  dots,
  "COLLECTION",
  "QUANTUM_DOTS_2026_EXP_1",
  "Batch 1, CdSe with ZnS shell",
  8,
);
const VARIANTS = [
  "oleic acid ligand",
  "annealed at 120 °C",
  "reference without shell",
  "second synthesis with slow cooling",
];
const samples = Array.from({ length: 340 }, (_, index) =>
  add(
    batch,
    "OBJECT",
    `QDS${index + 1}`,
    `QD sample ${index + 1}, ${VARIANTS[index % VARIANTS.length]}`,
    // Not in the order of the numbers, as after re-measuring old samples
    (index * 37) % 340,
  ),
);
add(dots, "COLLECTION", "QUANTUM_DOTS_2026_EXP_2", "Batch 2, planned", 9);
add(optics, "PROJECT", "LASER_SPECTROSCOPY", null);

/** Spaces of the inventory; all others belong to the lab notebook. */
const materials = add(null, "SPACE", "MATERIALS", null, 20);
const chemicals = add(materials, "PROJECT", "CHEMICALS", null);
const solvents = add(chemicals, "COLLECTION", "SOLVENTS", "Solvents");
for (const [index, name] of [
  "Toluene",
  "Acetone",
  "Isopropanol",
  "1-Octadecene",
].entries()) {
  add(solvents, "OBJECT", `CHEM${index + 1}`, name, index * 20);
}
const methods = add(null, "SPACE", "METHODS", null);
for (const space of childrenOf.get("") ?? []) {
  space.section =
    space === materials || space === methods ? "INVENTORY" : "LAB_NOTEBOOK";
}

/** From the space down to a sample far behind the first ones of its batch. */
export const navigationPathMock: NavigationNode[] = [
  optics,
  dots,
  batch,
  samples[336],
];

/** From the space down to an entry of a short list. */
export const navigationShortPathMock: NavigationNode[] = [
  teaching,
  labCourse,
  interferometer,
  interferometerEntries[0],
];

export const loadNavigationChildrenMock: LoadNavigationChildren = async (
  query,
) =>
  selectNavigationChildren(
    childrenOf.get(query.parent?.permId ?? "") ?? [],
    query,
    (node) => childrenOf.get(node.permId) ?? [],
  );
