import { describe, expect, it } from "vitest";
import { Module } from "../../src/module/Module.js";
import type { ModuleMetadata } from "../../src/module/ModuleMetadata.js";

class TestModule extends Module {}

const moduleMetadata: ModuleMetadata = {
	id: "scodi-test",
	name: "Scodi Test",
	service: { name: "Test service" },
	type: "analysis",
};

describe("Module", () => {
	it("copies the metadata and the log", () => {
		const module = new TestModule(moduleMetadata, "verbose");

		expect(module.id).toBe("scodi-test");
		expect(module.name).toBe("Scodi Test");
		expect(module.service).toStrictEqual({ name: "Test service" });
		expect(module.log).toBe("verbose");
	});

	it("keeps the log to normal when it is not enabled", () => {
		expect(new TestModule(moduleMetadata, "normal").log).toBe("normal");
	});
});
