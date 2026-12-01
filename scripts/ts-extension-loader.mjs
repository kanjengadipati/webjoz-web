// Test-only loader: Node's TypeScript stripping does not resolve extensionless
// relative imports, while Next's bundler does. Keep the app imports idiomatic.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function resolve(specifier, context, nextResolve) {
  // Next resolves "@/..." to the project root; mirror that for node:test.
  if (specifier.startsWith("@/")) {
    const relative = specifier.slice(2);
    const withExtension = /\.[cm]?[jt]sx?$/i.test(relative) ? relative : `${relative}.ts`;
    return nextResolve(pathToFileURL(path.join(projectRoot, withExtension)).href, context);
  }
  if (specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/i.test(specifier)) {
    try {
      return await nextResolve(`${specifier}.ts`, context);
    } catch {
      // Fall through to the original specifier (e.g. an index.ts directory).
    }
  }
  return nextResolve(specifier, context);
}
