import { describe, expect, it } from "vitest";
import { isModuleListenerDatabase } from "../../../src/module/listener/ModuleListenerDatabaseInterface.js";
import { Module } from "../../../src/module/Module.js";
import type { ModuleMetadata } from "../../../src/module/ModuleMetadata.js";

const moduleMetadata: ModuleMetadata = {
	id: "scodi-test",
	name: "Scodi Test",
	service: { name: "Test service" },
	type: "listener:database",
};

/**
 * Real package classes implement the interface methods as class methods,
 * i.e. on the prototype, not as own properties.
 */
class DatabaseListenerModule extends Module {
	hasPendingMigrations() {
		return Promise.resolve(false);
	}

	runPendingMigrations() {
		return Promise.resolve();
	}
}

/**
 * Some package classes may assign the methods as own properties in the constructor.
 * The type guard must detect both cases.
 */
class OwnPropertyDatabaseListenerModule extends Module {
	hasPendingMigrations = () => Promise.resolve(false);
	runPendingMigrations = () => Promise.resolve();
}

class OnlyHasPendingMigrationsModule extends Module {
	hasPendingMigrations() {
		return Promise.resolve(false);
	}
}

class OnlyRunPendingMigrationsModule extends Module {
	runPendingMigrations() {
		return Promise.resolve();
	}
}

class NotCallableDatabaseListenerModule extends Module {
	hasPendingMigrations = "not a function";

	runPendingMigrations() {
		return Promise.resolve();
	}
}

class PlainModule extends Module {}

describe("isModuleListenerDatabase", () => {
	it("returns true when the module defines both migration methods on its prototype", () => {
		expect(
			isModuleListenerDatabase(
				new DatabaseListenerModule(moduleMetadata, "normal"),
			),
		).toBe(true);
	});

	it("returns true when the module defines both migration methods as own properties", () => {
		expect(
			isModuleListenerDatabase(
				new OwnPropertyDatabaseListenerModule(moduleMetadata, "normal"),
			),
		).toBe(true);
	});

	it("returns false when only hasPendingMigrations is defined", () => {
		expect(
			isModuleListenerDatabase(
				new OnlyHasPendingMigrationsModule(moduleMetadata, "normal"),
			),
		).toBe(false);
	});

	it("returns false when only runPendingMigrations is defined", () => {
		expect(
			isModuleListenerDatabase(
				new OnlyRunPendingMigrationsModule(moduleMetadata, "normal"),
			),
		).toBe(false);
	});

	it("returns false when a migration method is defined but not callable", () => {
		expect(
			isModuleListenerDatabase(
				new NotCallableDatabaseListenerModule(moduleMetadata, "normal"),
			),
		).toBe(false);
	});

	it("returns false when no migration method is defined", () => {
		expect(
			isModuleListenerDatabase(new PlainModule(moduleMetadata, "normal")),
		).toBe(false);
	});
});
