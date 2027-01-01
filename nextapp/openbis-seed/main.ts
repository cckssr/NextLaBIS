import { callOpenbis } from "@/lib/openbis/rpc";
import { connect, server, userId } from "../openbis-tests/connection";
import { createPlan, seedOpenbis } from "./seedOpenbis";

/**
 * Compares a server with the mock data, and adds what is missing with
 * `--write`. See docs/modules/openbis.md.
 */
export async function main(args: string[]): Promise<void> {
  const unknown = args.filter((arg) => arg !== "--write");
  if (unknown.length > 0) throw new Error(`Unknown option ${unknown[0]}`);
  const write = args.includes("--write");

  const session = await connect();
  try {
    console.log(`${server.baseUrl} as ${userId}`);
    const plan = await createPlan(session);
    const results = await seedOpenbis(session, plan, write, (note) =>
      plan.notes.push(note),
    );
    console.table(
      results.map(({ name, total, missing }) => ({
        "": name,
        "mock data": total,
        [write ? "created or changed" : "missing or different"]: missing,
      })),
    );
    for (const note of plan.notes) console.log(`- ${note}`);
    if (!write && results.some(({ missing }) => missing > 0))
      console.log(
        "\nNothing was changed. To create or change it: npm run seed-openbis -- --write",
      );
  } finally {
    await callOpenbis(session, "logout");
  }
}
