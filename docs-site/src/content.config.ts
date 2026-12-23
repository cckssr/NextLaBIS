import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { z } from "astro/zod";

/**
 * The pages live in `docs/` at the repository root, not in this package, so
 * they stay readable on GitHub and next to the code they describe.
 */
export const collections = {
  docs: defineCollection({
    loader: glob({ base: "../docs", pattern: "**/*.{md,mdx}" }),
    schema: docsSchema({
      extend: z.object({
        /** Required here (optional in Starlight): used for search and link previews. */
        description: z.string(),
        /** Code this page documents; see scripts/check-docs.mjs. */
        covers: z.array(z.string()).optional(),
        /** Decision records only. */
        status: z
          .enum(["proposed", "accepted", "superseded", "deprecated"])
          .optional(),
        /** Decision records only: when the decision was made. */
        date: z.coerce.date().optional(),
      }),
    }),
  }),
};
