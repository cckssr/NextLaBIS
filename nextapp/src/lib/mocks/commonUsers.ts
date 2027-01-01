/**
 * Shared mock user definitions used across all mock data files
 * Ensures consistency in user attribution throughout the hierarchy
 */

import type { PersonRef } from "@/lib/model/OpenBISModel";

export const commonUsers = {
  johnDoe: {
    userId: "john.doe",
    firstName: "Dr.",
    lastName: "Doe",
  },
  janeDoe: {
    userId: "jane.doe",
    firstName: "Prof.",
    lastName: "Doe",
  },
  bobSmith: {
    userId: "bob.smith",
    firstName: "Dr.",
    lastName: "Smith",
  },
  aliceWilson: {
    userId: "alice.wilson",
    firstName: "Dr.",
    lastName: "Wilson",
  },
  charlesLi: {
    userId: "charles.li",
    firstName: "Prof.",
    lastName: "Li",
  },
  mariaGarcia: {
    userId: "maria.garcia",
    firstName: "Dr.",
    lastName: "Garcia",
  },
  davidBrown: {
    userId: "david.brown",
    firstName: "Dr.",
    lastName: "Brown",
  },
  sophiaDavis: {
    userId: "sophia.davis",
    firstName: "Prof.",
    lastName: "Davis",
  },
  /** The server itself: owner of what openBIS created; has no name. */
  system: { userId: "system" },
} satisfies Record<string, PersonRef>;
