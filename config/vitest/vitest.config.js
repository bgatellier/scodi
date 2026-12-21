import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["tests/**/*.test.ts"],
		environment: "node",
		passWithNoTests: true,
		coverage: {
			provider: "v8",
			reporter: ["lcov"],
			include: ["src/**/*.ts"],
			clean: true,
		},
	},
});
