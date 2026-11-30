// Test-only loader: Node's TypeScript stripping does not resolve extensionless
// relative imports, while Next's bundler does. Keep the app imports idiomatic.
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/i.test(specifier)) {
    try {
      return await nextResolve(`${specifier}.ts`, context);
    } catch {
      // Fall through to the original specifier (e.g. an index.ts directory).
    }
  }
  return nextResolve(specifier, context);
}
