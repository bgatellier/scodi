import type { GenericReport } from "../../report/Report.js";
import type { Result } from "../../report/Result.js";
import type { Module } from "../Module.js";

/**
 * Define a listener package.
 */
export interface ModuleListenerInterface extends Module {
	notifyAnalysisDone(report: GenericReport<Result>): Promise<unknown>;
}

/**
 * Constructor interface signature
 * @see {@link https://www.typescriptlang.org/docs/handbook/interfaces.html#difference-between-the-static-and-instance-sides-of-classes}
 */
export type ModuleListener = new () => ModuleListenerInterface;

/**
 * Checks if a package is a listener one.
 * @see {@link https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates | User-Defined Type Guards}
 */
export function isModuleListener(
	module: Module,
): module is ModuleListenerInterface {
	return (module as ModuleListenerInterface).notifyAnalysisDone !== undefined;
}
