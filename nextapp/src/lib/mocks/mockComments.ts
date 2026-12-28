/** Comments as pages show them, for stories. */
import type { EntityComment } from "@/lib/comments/model";
import { commonUsers } from "./commonUsers";

export const mockComments: EntityComment[] = [
  {
    author: commonUsers.davidBrown,
    date: new Date("2025-12-01T09:00:00Z"),
    text: "Aliquot taken for the absorption calibration.",
  },
  {
    // The ELN knows only the login name of a user who was deleted.
    author: { userId: "jdoe" },
    date: new Date("2026-02-12T14:35:00Z"),
    text: "Absorption at 580 nm is 4 % lower than in December.\nCheck before use:\n  1. shake for 2 min\n  2. compare with QD_REF_Blank, A < 0.02",
  },
];

/** What the ELN would not write, but other scripts might. */
export const incompleteComments: EntityComment[] = [
  { author: null, date: null, text: "Imported from the old lab book." },
  { author: commonUsers.mariaGarcia, date: new Date(0), text: "" },
];

export const longComments: EntityComment[] = [
  {
    author: {
      userId: "a.user.with.a.very.long.login.name@physics.example.org",
    },
    date: new Date("2026-02-20T08:00:00Z"),
    text: `Raw data: /exports/qd/${"spectrum_2026_02_20_".repeat(10)}.csv`,
  },
];

export const manyComments: EntityComment[] = Array.from(
  { length: 23 },
  (_, index) => ({
    author: index % 3 ? commonUsers.janeDoe : commonUsers.charlesLi,
    date: new Date(Date.UTC(2026, 1, index + 1, 7, 30)),
    text: `Day ${index + 1}: no precipitation.`,
  }),
);
