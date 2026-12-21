import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { compileFunction } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const compiledModules = new Map();

// Run the production TypeScript, replacing only the Cloudflare environment.
// TypeScript is already a project dependency; no build output is written.
export function createLoader(db) {
  const modules = new Map();

  function load(specifier) {
    if (specifier === "@opennextjs/cloudflare") {
      return { getCloudflareContext: () => ({ env: { DB: db } }) };
    }

    if (!specifier.startsWith("@/")) {
      return require(specifier);
    }

    if (!modules.has(specifier)) {
      const filename = fileURLToPath(
        new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url)
      );

      if (!compiledModules.has(filename)) {
        const { outputText } = ts.transpileModule(readFileSync(filename, "utf8"), {
          compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
          },
          fileName: filename,
        });
        compiledModules.set(
          filename,
          compileFunction(outputText, ["require", "module", "exports"], {
            filename,
          })
        );
      }

      const loadedModule = { exports: {} };
      modules.set(specifier, loadedModule);
      compiledModules.get(filename)(load, loadedModule, loadedModule.exports);
    }

    return modules.get(specifier).exports;
  }

  return load;
}
