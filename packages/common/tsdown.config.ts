import { defineConfig } from "tsdown";
import configShared from "@config/tsdown";

export default defineConfig({
	...configShared,
	// MikroORM derives entity names from class.name (EntitySchema meta.name):
	// the entity classes live in this package's bundle, so keep class and
	// function names to preserve ReportEntity/ServiceEntity at runtime.
	minify: {
		compress: { keepNames: { function: true, class: true } },
		mangle: { keepNames: true },
	},
});
