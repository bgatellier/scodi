import { existsSync } from "node:fs";
import { defineConfig } from "tsdown";

// Shared build configuration for every @scodi/* package. Each package's
// tsdown.config.ts re-exports this default export; tsdown runs from the
// package directory (moon build task), so every relative path below resolves
// against that package.
export default defineConfig({
	// The CLI's ModuleLoader imports lib/envSchema.js by constructed path at
	// runtime, so a package that has an env schema must keep it as a separate
	// output file next to index.js.
	entry: [
		"src/index.ts",
		...(existsSync("src/envSchema.ts") ? ["src/envSchema.ts"] : []),
	],
	format: "esm",
	platform: "node",
	target: "esnext",
	// Build-specific tsconfig: src-only include, no tests.
	tsconfig: "./tsconfig.build.json",
	// Emit .js/.d.ts (the package type is "module"), not .mjs/.d.mts.
	fixedExtension: false,
	outDir: "lib",
	clean: true,
	minify: true,
	dts: true,
	deps: {
		// Bundle relative imports only: every bare specifier (dependencies,
		// peerDependencies, devDependencies, workspace packages) stays
		// external, so runtime resolution is unchanged.
		neverBundle: true,
	},
});
