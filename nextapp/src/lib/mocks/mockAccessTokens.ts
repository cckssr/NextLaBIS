/** Access tokens of several users for Storybook. */
import type { AccessToken } from "@/lib/accessTokens/accessToken";
import { commonUsers } from "./commonUsers";

/** The latest first, as the page gets them. "Now" is 2026-03-01. */
export const mockAccessTokens: AccessToken[] = [
  {
    id: "a1",
    name: "Nightly export",
    owner: commonUsers.mariaGarcia,
    isOwn: true,
    created: new Date("2026-02-20T09:00:00Z"),
    validTo: new Date("2026-03-22T09:00:00Z"),
    state: "valid",
    lastUsed: new Date("2026-03-01T02:00:00Z"),
  },
  {
    id: "b2",
    name: "Spectrometer upload",
    owner: commonUsers.johnDoe,
    isOwn: false,
    created: new Date("2026-02-15T10:30:00Z"),
    validTo: new Date("2026-03-15T10:30:00Z"),
    state: "valid",
    lastUsed: null,
  },
  {
    id: "c3",
    name: "Jupyter on my laptop",
    owner: commonUsers.mariaGarcia,
    isOwn: true,
    created: new Date("2026-02-02T14:00:00Z"),
    validTo: new Date("2026-03-04T14:00:00Z"),
    state: "expiresSoon",
    lastUsed: null,
  },
  {
    id: "d4",
    name: "Workshop",
    owner: commonUsers.mariaGarcia,
    isOwn: true,
    created: new Date("2026-01-10T08:00:00Z"),
    validTo: new Date("2026-02-09T08:00:00Z"),
    state: "expired",
    lastUsed: new Date("2026-01-12T16:45:00Z"),
  },
];
