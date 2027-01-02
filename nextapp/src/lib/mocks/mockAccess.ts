/** Users, groups, and roles; the spaces are those of the other mocks. */
import type { RoleEntry, UserAccount, UserGroup } from "@/lib/access/model";
import { commonUsers } from "./commonUsers";

const {
  johnDoe,
  janeDoe,
  bobSmith,
  aliceWilson,
  charlesLi,
  mariaGarcia,
  davidBrown,
  sophiaDavis,
} = commonUsers;

export const mockUsers: UserAccount[] = [
  aliceWilson,
  bobSmith,
  charlesLi,
  davidBrown,
  janeDoe,
  johnDoe,
  mariaGarcia,
  sophiaDavis,
].map((user) => ({
  ...user,
  email: `${user.userId}@example.org`,
  isActive: user !== davidBrown,
  registrationDate: new Date("2025-03-01T08:00:00Z"),
}));

export const mockGroups: UserGroup[] = [
  {
    code: "MAGNETISM",
    description: "Group of Prof. Doe",
    members: [janeDoe, johnDoe, sophiaDavis],
  },
  { code: "STUDENTS", members: [charlesLi] },
];

const userRole = (
  id: string,
  user: { userId: string; firstName: string; lastName: string },
  scope: string,
  role: RoleEntry["role"],
): RoleEntry => ({
  id,
  grantee: { kind: "USER", id: user.userId },
  granteeName: `${user.firstName} ${user.lastName}`,
  scope,
  role,
});

const groupRole = (
  id: string,
  code: string,
  scope: string,
  role: RoleEntry["role"],
): RoleEntry => ({
  id,
  grantee: { kind: "GROUP", id: code },
  granteeName: code,
  scope,
  role,
});

/** The roles for the whole server first, as the pages get them. */
export const mockRoles: RoleEntry[] = [
  userRole("1", mariaGarcia, "/", "ADMIN"),
  userRole("2", bobSmith, "/", "OBSERVER"),
  groupRole("3", "MAGNETISM", "/SPACE_ONE", "USER"),
  userRole("4", janeDoe, "/SPACE_ONE", "ADMIN"),
  userRole("5", aliceWilson, "/SPACE_ONE", "POWER_USER"),
  groupRole("6", "STUDENTS", "/SPACE_ONE/QD_CHAR_2024", "OBSERVER"),
];
