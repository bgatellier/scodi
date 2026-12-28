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
 * Constructor interface signature
 * @see {@link https://www.typescriptlang.org/docs/handbook/interfaces.html#difference-between-the-static-and-instance-sides-of-classes}
 */
export type ModuleListenerDatabase = new () => ModuleListenerDatabaseInterface;

/**
 * Checks if a package is a database listener one.
 * @see {@link https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates | User-Defined Type Guards}
 */
export function isModuleListenerDatabase(
	module: Module,
): module is ModuleListenerDatabaseInterface {
	return (
		(module as ModuleListenerDatabaseInterface).hasPendingMigrations !==
			undefined &&
		(module as ModuleListenerDatabaseInterface).runPendingMigrations !==
			undefined
	);
}
