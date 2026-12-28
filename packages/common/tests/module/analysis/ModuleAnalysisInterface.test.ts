import { describe, expect, it } from "vitest";
import { isModuleAnalysis } from "../../../src/module/analysis/ModuleAnalysisInterface.js";
import { Module } from "../../../src/module/Module.js";
import type { ModuleMetadata } from "../../../src/module/ModuleMetadata.js";

const moduleMetadata: ModuleMetadata = {
	id: "scodi-test",
	name: "Scodi Test",
	service: { name: "Test service" },
	type: "analysis",
};

/**
 * Real modules implement the interface methods as class methods,
 * i.e. on the prototype, not as own properties.
 */
class AnalysisModule extends Module {
	startAnalysis() {
		return Promise.resolve(null);
	}
}

/**
 * Some modules may assign the method as an own property in the constructor
 * (e.g. this.startAnalysis = ...). The type guard must detect both cases.
 */
class OwnPropertyAnalysisModule extends Module {
	startAnalysis = () => Promise.resolve(null);
}

class PlainModule extends Module {}

describe("isModuleAnalysis", () => {
	it("returns true when the module defines startAnalysis on its prototype", () => {
		expect(isModuleAnalysis(new AnalysisModule(moduleMetadata, "normal"))).toBe(
			true,
		);
	});

	it("returns true when the module defines startAnalysis as an own property", () => {
		expect(
			isModuleAnalysis(new OwnPropertyAnalysisModule(moduleMetadata, "normal")),
		).toBe(true);
	});

	it("returns false when the module does not define startAnalysis", () => {
		expect(isModuleAnalysis(new PlainModule(moduleMetadata, "normal"))).toBe(
			false,
		);
	});
});
