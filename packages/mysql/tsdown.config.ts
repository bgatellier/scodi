import { defineConfig } from "tsdown";
import configShared from "@config/tsdown";

export default defineConfig({
	...configShared,
	// Keep class and function names like @scodi/common does: this package
	// wires MikroORM (migration class, module and client classes) and reads
	// entity metadata minted from class names.
	minify: {
		compress: { keepNames: { function: true, class: true } },
		mangle: { keepNames: true },
	},
});
