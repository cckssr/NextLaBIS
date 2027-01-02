import type { TypeGroup } from "@/lib/masterdata/typeGroups";

const holder = globalThis as typeof globalThis & {
  // Routes can have their own copy of a module; `globalThis` is one for all.
  mockTypeGroups?: TypeGroup[];
};

/** Like `changedTypes`, what the user changes lasts until the server restarts. */
export const getMockTypeGroups = (): TypeGroup[] =>
  (holder.mockTypeGroups ??= [
    {
      code: "DIFFRACTION_AND_IMAGING",
      typeCodes: ["MICROSCOPY", "THERMOGRAPHY", "XRD"],
    },
    {
      code: "ELECTRIC_AND_MAGNETIC",
      typeCodes: ["ELECTRICAL_CHARACTERIZATION", "MAGNETOMETRY"],
    },
    { code: "NOT_SORTED_YET", typeCodes: [] },
  ]);

export const setMockTypeGroups = (groups: readonly TypeGroup[]): void => {
  holder.mockTypeGroups = groups.toSorted((a, b) =>
    a.code.localeCompare(b.code),
  );
};
