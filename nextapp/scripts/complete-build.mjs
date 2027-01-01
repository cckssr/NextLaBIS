// Runs after "next build". Adds the files to .next/standalone that Next.js
// leaves to a CDN, so that the folder is the whole app: "node server.js".
import { cpSync, existsSync, rmSync } from "node:fs";

const APP = ".next/standalone";

cpSync(".next/static", `${APP}/.next/static`, { recursive: true });
cpSync("public", `${APP}/public`, {
  recursive: true,
  // The images of the mock data.
  filter: (path) => path !== "public/openbis",
});

// Next.js always adds sharp for next/image, which the app does not use. It is
// the only part that depends on the processor.
for (const name of ["sharp", "@img"])
  rmSync(`${APP}/node_modules/${name}`, { recursive: true, force: true });

if (!existsSync(`${APP}/server.js`))
  throw new Error(`${APP}/server.js is missing`);
