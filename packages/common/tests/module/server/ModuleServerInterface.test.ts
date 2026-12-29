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

class ServerModule extends Module {
	createServer() {
		return Promise.resolve(null);
	}
}

class OwnPropertyServerModule extends Module {
	createServer = () => Promise.resolve(null);
}

class NotCallableServerModule extends Module {
	createServer = "not a function";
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

	it("returns false when createServer is defined but not callable", () => {
		expect(
			isModuleServer(new NotCallableServerModule(moduleMetadata, "normal")),
		).toBe(false);
	});

	it("returns false when the module does not define createServer", () => {
		expect(isModuleServer(new PlainModule(moduleMetadata, "normal"))).toBe(
			false,
		);
	});
});
