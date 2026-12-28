import { describe, expect, it } from "vitest";
import { Module } from "../../../src/module/Module.js";
import type { ModuleMetadata } from "../../../src/module/ModuleMetadata.js";
import { isModuleServer } from "../../../src/module/server/ModuleServerInterface.js";

const moduleMetadata: ModuleMetadata = {
	id: "scodi-test",
	name: "Scodi Test",
	service: { name: "Test service" },
	type: "server",
};

/**
 * Real modules implement the interface methods as class methods,
 * i.e. on the prototype, not as own properties.
 */
class ServerModule extends Module {
	createServer() {
		return Promise.resolve(null);
	}
}

/**
 * Some modules may assign the method as an own property in the constructor.
 * The type guard must detect both cases.
 */
class OwnPropertyServerModule extends Module {
	createServer = () => Promise.resolve(null);
}

class PlainModule extends Module {}

describe("isModuleServer", () => {
	it("returns true when the module defines createServer on its prototype", () => {
		expect(isModuleServer(new ServerModule(moduleMetadata, "normal"))).toBe(
			true,
		);
	});

	it("returns true when the module defines createServer as an own property", () => {
		expect(
			isModuleServer(new OwnPropertyServerModule(moduleMetadata, "normal")),
		).toBe(true);
	});

	it("returns false when the module does not define createServer", () => {
		expect(isModuleServer(new PlainModule(moduleMetadata, "normal"))).toBe(
			false,
		);
	});
});
