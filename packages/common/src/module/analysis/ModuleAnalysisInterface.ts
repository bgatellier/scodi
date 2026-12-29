import type { GenericReport, Module } from "../../index.js";
import type { Result } from "../../report/Result.js";
import type { Config } from "../config/Config.js";

/**
 * Define an analysis package.
 */
export interface ModuleAnalysisInterface<
	C extends Config,
	R extends GenericReport<Result>,
> extends Module {
	startAnalysis: (conf: C, thresholds?: number) => Promise<R>;
}

/**
 * Checks if a package is an analysis one.
 *
 * Only the callability of `startAnalysis` can be checked at runtime: the
 * config and report types are erased, so the module is narrowed to the widest
 * instantiation rather than to caller-chosen generics.
 * @see {@link https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates | User-Defined Type Guards}
 */
export function isModuleAnalysis(
	module: Module,
): module is ModuleAnalysisInterface<Config, GenericReport<Result>> {
	return (
		"startAnalysis" in module && typeof module.startAnalysis === "function"
	);
}
