import configShared from "@config/vitest";
import { mergeConfig } from "vitest/config";

// Replicate the bunfig.toml [test] preload (removed with bun): run
// tests/helpers/setup.ts before every test file, so env.SCODI_MYSQL_DATABASE_URL
// is set and the @mikro-orm/core mock is registered before any test module
// (and its import graph) is loaded.
export default mergeConfig(configShared, {
	test: {
		setupFiles: ["./tests/helpers/setup.ts"],
	},
});
