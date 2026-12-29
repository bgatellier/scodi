import type { Module } from "../Module.js";
import type { ModuleListenerInterface } from "./ModuleListenerInterface.js";

/**
 * Define a database listener package.
 */
export interface ModuleListenerDatabaseInterface
	extends ModuleListenerInterface {
	hasPendingMigrations(): Promise<boolean>;
	runPendingMigrations(): Promise<void>;
}

/**
 * Checks if a package is a database listener one.
 * @see {@link https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates | User-Defined Type Guards}
 */
export function isModuleListenerDatabase(
	module: Module,
): module is ModuleListenerDatabaseInterface {
	return (
		"hasPendingMigrations" in module &&
		typeof module.hasPendingMigrations === "function" &&
		"runPendingMigrations" in module &&
		typeof module.runPendingMigrations === "function"
	);
}
