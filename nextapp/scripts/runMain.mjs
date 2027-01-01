/**
 * Runs the function `main` of a TypeScript file with the arguments of the
 * command. Vite loads it, because Node.js knows neither the alias `@/` nor
 * imports without a file extension.
 */
import path from "node:path";
import { runnerImport } from "vite";

const root = path.join(import.meta.dirname, "..");

export async function runMain(file) {
  try {
    const { module } = await runnerImport(path.join(root, file), {
      root,
      configFile: false,
      logLevel: "error",
      resolve: { alias: { "@": path.join(root, "src") } },
    });
    await module.main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
